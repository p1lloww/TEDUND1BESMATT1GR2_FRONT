import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
  MatCell,
  MatCellDef,
  MatColumnDef,
  MatHeaderCell,
  MatHeaderCellDef,
  MatHeaderRow,
  MatHeaderRowDef,
  MatNoDataRow,
  MatRow,
  MatRowDef,
  MatTable,
} from '@angular/material/table';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, Observable } from 'rxjs';

import { AuthRole } from '../../../../core/auth/models/auth';
import { Alert } from '../../../../shared/components/alert/alert.component';
import { Confirmation } from '../../../../shared/components/confirmation-dialog/confirmation.service';
import { PageHeader } from '../../../../shared/components/page-header/page-header.component';
import { Prompt } from '../../../../shared/components/prompt-dialog/prompt.service';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge.component';
import { generalMessage } from '../../../../shared/forms/field-messages';
import { registrationStatusLabel } from '../../../../shared/models/registration-status';
import { DatePtBrPipe } from '../../../../shared/pipes/date-pt-br.pipe';
import { PhonePtBrPipe } from '../../../../shared/pipes/phone-pt-br.pipe';
import { Account, ROLE_OPTIONS, roleLabel } from '../../../identity/models/account';
import { Accounts } from '../../../identity/services/accounts.service';
import { Professor } from '../../models/academic';
import { Professors } from '../../services/professors.service';

/**
 * Página de um docente (RF015 a RF019): dados, histórico de situação com os motivos, inativação
 * com motivo e a conta de acesso, com os perfis e o link de senha (D25, IDA-09).
 */
@Component({
  selector: 'app-professor-details',
  imports: [
    Alert,
    DatePtBrPipe,
    MatButton,
    MatCell,
    MatCellDef,
    MatColumnDef,
    MatHeaderCell,
    MatHeaderCellDef,
    MatHeaderRow,
    MatHeaderRowDef,
    MatNoDataRow,
    MatRow,
    MatRowDef,
    MatTable,
    PageHeader,
    PhonePtBrPipe,
    RouterLink,
    StatusBadge,
  ],
  templateUrl: './professor-details.component.html',
  styleUrl: './professor-details.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfessorDetailsPage implements OnInit {
  private readonly professors = inject(Professors);
  private readonly accounts = inject(Accounts);
  private readonly confirmation = inject(Confirmation);
  private readonly prompt = inject(Prompt);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  protected readonly historyColumns = ['status', 'reason', 'changedBy', 'changedAt'];
  protected readonly roleOptions = ROLE_OPTIONS;
  protected readonly statusLabel = registrationStatusLabel;

  protected readonly professor = signal<Professor | null>(null);
  protected readonly loadError = signal('');
  protected readonly actionError = signal('');
  protected readonly notice = signal('');

  protected readonly account = signal<Account | null>(null);
  protected readonly accountError = signal('');
  protected readonly accountNotice = signal('');
  protected readonly accountWarning = signal('');
  protected readonly isAccountBusy = signal(false);

  /** Login do administrador responsável por cada registro do histórico, pelo id da conta (RF018). */
  protected readonly responsibles = signal<Record<string, string>>({});

  ngOnInit(): void {
    this.professors.get(this.id).subscribe({
      next: (professor) => {
        this.professor.set(professor);
        this.loadAccount(professor);
        this.loadResponsibles(professor);
      },
      error: (error: HttpErrorResponse) =>
        this.loadError.set(
          generalMessage(error, [], 'Não foi possível carregar o docente. Tente novamente.'),
        ),
    });
  }

  /** Inativa com o motivo, que fica no histórico (RF017, RN009). O acesso do docente é bloqueado. */
  protected deactivate(professor: Professor): void {
    this.prompt
      .ask({
        title: `Inativar ${professor.fullName}?`,
        message:
          'O docente perde o acesso ao sistema e não recebe novos vínculos. O motivo fica no histórico.',
        label: 'Motivo da inativação',
        field: 'reason',
        maxLength: 500,
        multiline: true,
        tone: 'danger',
        confirmLabel: 'Inativar docente',
        requiredMessage: 'Informe o motivo da inativação.',
        submit: (reason) => this.professors.deactivate(this.id, reason),
      })
      .subscribe((saved) => {
        if (saved) {
          this.actionError.set('');
          this.notice.set('Docente inativado.');
          this.professor.set(saved);
          this.loadAccount(saved);
          this.loadResponsibles(saved);
        }
      });
  }

  protected hasRole(account: Account, role: AuthRole): boolean {
    return account.roles.includes(role);
  }

  protected grant(account: Account, role: AuthRole): void {
    this.changeAccount(
      this.accounts.grant(account.id, role),
      `Perfil ${roleLabel(role)} atribuído.`,
      'Não foi possível atribuir o perfil. Tente novamente.',
    );
  }

  /** Revogar encerra as sessões da conta (IDA-04): pede confirmação antes. */
  protected revoke(account: Account, role: AuthRole): void {
    this.confirmation
      .confirm({
        title: `Revogar o perfil ${roleLabel(role)}?`,
        message: 'A conta perde o acesso às telas deste perfil e precisa entrar de novo.',
        confirmLabel: 'Revogar perfil',
      })
      .subscribe((confirmed) => {
        if (confirmed) {
          this.changeAccount(
            this.accounts.revoke(account.id, role),
            `Perfil ${roleLabel(role)} revogado.`,
            'Não foi possível revogar o perfil. Tente novamente.',
          );
        }
      });
  }

  /**
   * Reenvia o convite (senha ainda não definida) ou envia o link de redefinição (IDA-09). O link
   * vai para o e-mail de contato; nenhuma senha aparece aqui (D25).
   */
  protected sendPasswordLink(account: Account, professor: Professor): void {
    this.clearAccountMessages();
    this.isAccountBusy.set(true);

    this.accounts
      .sendPasswordLink(account.id)
      .pipe(finalize(() => this.isAccountBusy.set(false)))
      .subscribe({
        next: (link) => {
          const what = link.purpose === 'INVITE' ? 'O convite' : 'O link de redefinição de senha';

          if (link.emailSent) {
            this.accountNotice.set(`${what} foi enviado para ${professor.email}.`);
          } else {
            this.accountWarning.set(
              `${what} foi gerado, mas o e-mail não saiu. Tente novamente mais tarde.`,
            );
          }
        },
        error: (error: HttpErrorResponse) =>
          this.accountError.set(
            generalMessage(error, [], 'Não foi possível enviar o link. Tente novamente.'),
          ),
      });
  }

  private changeAccount(request: Observable<Account>, notice: string, fallback: string): void {
    this.clearAccountMessages();
    this.isAccountBusy.set(true);

    request.pipe(finalize(() => this.isAccountBusy.set(false))).subscribe({
      next: (account) => {
        this.account.set(account);
        this.accountNotice.set(notice);
      },
      // Ex.: o docente não pode ficar sem o perfil Usuário, nem o sistema sem administrador.
      error: (error: HttpErrorResponse) =>
        this.accountError.set(generalMessage(error, [], fallback)),
    });
  }

  private loadAccount(professor: Professor): void {
    if (!professor.accountId) {
      this.account.set(null);
      this.accountError.set('Este docente não tem conta de acesso.');
      return;
    }

    this.accounts.get(professor.accountId).subscribe({
      next: (account) => {
        this.account.set(account);
        this.accountError.set('');
      },
      error: (error: HttpErrorResponse) =>
        this.accountError.set(
          generalMessage(
            error,
            [],
            'Não foi possível carregar a conta de acesso. Tente novamente.',
          ),
        ),
    });
  }

  /**
   * O histórico traz só o id da conta de quem fez o registro: busca o login de cada uma, uma vez.
   * Se a busca falhar, a coluna fica sem o responsável.
   */
  private loadResponsibles(professor: Professor): void {
    const known = this.responsibles();
    const ids = new Set(
      professor.statusHistory
        .map((entry) => entry.changedByAccountId)
        .filter((id): id is string => id !== null && !(id in known)),
    );

    for (const id of ids) {
      this.accounts.get(id).subscribe({
        next: (account) =>
          this.responsibles.update((logins) => ({ ...logins, [id]: account.login })),
        error: () => undefined,
      });
    }
  }

  private clearAccountMessages(): void {
    this.accountError.set('');
    this.accountNotice.set('');
    this.accountWarning.set('');
  }
}
