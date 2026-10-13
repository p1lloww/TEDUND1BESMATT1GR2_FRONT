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
  MatRow,
  MatRowDef,
  MatTable,
} from '@angular/material/table';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { Alert } from '../../../../shared/components/alert/alert.component';
import { Confirmation } from '../../../../shared/components/confirmation-dialog/confirmation.service';
import { PageHeader } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge.component';
import { generalMessage } from '../../../../shared/forms/field-messages';
import { DatePtBrPipe } from '../../../../shared/pipes/date-pt-br.pipe';
import { licenseTypeLabel } from '../../../spaces/models/space';
import { CatalogSpace, SoftwareRequest } from '../../models/software-request';
import { SoftwareRequests } from '../../services/software-requests.service';

/** Página de uma solicitação de software do usuário, com os itens e o cancelamento (RF046). */
@Component({
  selector: 'app-software-request-details',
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
    MatRow,
    MatRowDef,
    MatTable,
    PageHeader,
    RouterLink,
    StatusBadge,
  ],
  templateUrl: './software-request-details.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SoftwareRequestDetailsPage implements OnInit {
  private readonly softwareRequests = inject(SoftwareRequests);
  private readonly confirmation = inject(Confirmation);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  protected readonly itemColumns = ['softwareName', 'licenseType', 'purpose'];
  protected readonly licenseLabel = licenseTypeLabel;

  protected readonly request = signal<SoftwareRequest | null>(null);
  protected readonly loadError = signal('');
  protected readonly actionError = signal('');
  protected readonly notice = signal('');

  /** undefined quando o laboratório já não está ativo, ou enquanto a consulta não chega. */
  protected readonly lab = signal<CatalogSpace | undefined>(undefined);
  /** Motivo da reprovação; só "minhas solicitações" o devolve. */
  protected readonly justification = signal('');

  ngOnInit(): void {
    this.softwareRequests.get(this.id).subscribe({
      next: (request) => {
        this.request.set(request);
        this.loadLab(request.computerLabId);

        if (request.status === 'REJECTED') {
          this.loadJustification();
        }
      },
      error: (error: HttpErrorResponse) =>
        this.loadError.set(
          generalMessage(error, [], 'Não foi possível carregar a solicitação. Tente novamente.'),
        ),
    });
  }

  protected cancel(): void {
    this.confirmation
      .confirm({
        title: 'Cancelar a solicitação?',
        message:
          'A solicitação deixa de ser analisada e não pode ser reaberta. ' +
          'Para pedir os softwares de novo, faça outra solicitação.',
        confirmLabel: 'Cancelar solicitação',
      })
      .subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }

        this.actionError.set('');
        this.notice.set('');

        this.softwareRequests.cancel(this.id).subscribe({
          next: (request) => {
            this.request.set(request);
            this.notice.set('Solicitação cancelada.');
          },
          error: (error: HttpErrorResponse) =>
            this.actionError.set(
              generalMessage(
                error,
                [],
                'Não foi possível cancelar a solicitação. Tente novamente.',
              ),
            ),
        });
      });
  }

  // As duas consultas abaixo só completam a página: se falharem, ela continua útil sem elas.

  private loadLab(labId: string): void {
    this.softwareRequests.spaces().subscribe({
      next: (spaces) => this.lab.set(spaces.find((space) => space.id === labId)),
      error: () => this.lab.set(undefined),
    });
  }

  private loadJustification(): void {
    this.softwareRequests.mine().subscribe({
      next: (requests) =>
        this.justification.set(
          requests.find((request) => request.id === this.id)?.justification ?? '',
        ),
      error: () => this.justification.set(''),
    });
  }
}
