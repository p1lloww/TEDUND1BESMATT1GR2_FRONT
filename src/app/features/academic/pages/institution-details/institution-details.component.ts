import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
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
import { finalize } from 'rxjs';

import { Alert } from '../../../../shared/components/alert/alert.component';
import { Confirmation } from '../../../../shared/components/confirmation-dialog/confirmation.service';
import { PageHeader } from '../../../../shared/components/page-header/page-header.component';
import { Prompt } from '../../../../shared/components/prompt-dialog/prompt.service';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge.component';
import { FieldErrors } from '../../../../shared/directives/field-errors.directive';
import {
  fieldMessages,
  generalMessage,
  readApiError,
} from '../../../../shared/forms/field-messages';
import { ApiError } from '../../../../shared/models/api-error';
import { registrationStatusLabel } from '../../../../shared/models/registration-status';
import { DatePtBrPipe } from '../../../../shared/pipes/date-pt-br.pipe';
import { PhonePtBrPipe } from '../../../../shared/pipes/phone-pt-br.pipe';
import { InstitutionDetails, ProRectorate } from '../../models/academic';
import { Institutions } from '../../services/institutions.service';

const PRO_RECTORATE_FIELDS = ['name', 'proRectorName'] as const;
type ProRectorateField = (typeof PRO_RECTORATE_FIELDS)[number];

const PRO_RECTORATE_MESSAGES: Record<ProRectorateField, Record<string, string>> = {
  name: { required: 'Informe o nome da pró-reitoria.' },
  proRectorName: { required: 'Informe o nome do pró-reitor.' },
};

/** Página de uma IES: dados, reitor e pró-reitorias (RF005 a RF008). */
@Component({
  selector: 'app-institution-details',
  imports: [
    Alert,
    DatePtBrPipe,
    FieldErrors,
    MatButton,
    MatCell,
    MatCellDef,
    MatColumnDef,
    MatError,
    MatFormField,
    MatHeaderCell,
    MatHeaderCellDef,
    MatHeaderRow,
    MatHeaderRowDef,
    MatInput,
    MatLabel,
    MatNoDataRow,
    MatRow,
    MatRowDef,
    MatTable,
    PageHeader,
    PhonePtBrPipe,
    ReactiveFormsModule,
    RouterLink,
    StatusBadge,
  ],
  templateUrl: './institution-details.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstitutionDetailsPage implements OnInit {
  private readonly institutions = inject(Institutions);
  private readonly confirmation = inject(Confirmation);
  private readonly prompt = inject(Prompt);
  private readonly formBuilder = inject(FormBuilder);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  protected readonly rectorColumns = ['name', 'startedAt', 'endedAt'];
  protected readonly proRectorateColumns = ['name', 'proRector', 'status', 'actions'];
  protected readonly statusLabel = registrationStatusLabel;

  protected readonly institution = signal<InstitutionDetails | null>(null);
  protected readonly loadError = signal('');
  /** Recusa de uma ação da página (inativar a IES ou uma pró-reitoria). */
  protected readonly actionError = signal('');
  protected readonly notice = signal('');

  protected readonly isAddingProRectorate = signal(false);
  protected readonly proRectorateError = signal('');
  private readonly proRectorateApiError = signal<ApiError | null>(null);

  protected readonly proRectorateForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required]],
    proRectorName: ['', [Validators.required]],
  });

  ngOnInit(): void {
    this.institutions.get(this.id).subscribe({
      next: (institution) => this.institution.set(institution),
      error: (error: HttpErrorResponse) =>
        this.loadError.set(
          generalMessage(error, [], 'Não foi possível carregar a IES. Tente novamente.'),
        ),
    });
  }

  protected deactivate(institution: InstitutionDetails): void {
    this.confirmation
      .confirm({
        title: `Inativar a ${institution.acronym}?`,
        message:
          'A IES deixa de aceitar novos cadastros vinculados a ela. O histórico continua disponível.',
        confirmLabel: 'Inativar IES',
      })
      .subscribe((confirmed) => {
        if (confirmed) {
          this.run(this.institutions.deactivate(this.id), 'IES inativada.');
        }
      });
  }

  protected appointRector(institution: InstitutionDetails): void {
    const hasRector = institution.currentRector !== null;

    this.prompt
      .ask({
        title: hasRector ? 'Registrar novo reitor' : 'Registrar reitor',
        message: hasRector
          ? `${institution.currentRector?.name} passa para o histórico de reitores.`
          : undefined,
        label: 'Nome do reitor',
        field: 'name',
        maxLength: 150,
        confirmLabel: 'Registrar reitor',
        requiredMessage: 'Informe o nome do reitor.',
        submit: (name) => this.institutions.appointRector(this.id, name),
      })
      .subscribe((saved) => this.applySaved(saved, 'Reitor registrado.'));
  }

  protected proRectorateErrors(field: ProRectorateField): string[] {
    return fieldMessages(
      this.proRectorateForm.controls[field],
      this.proRectorateApiError(),
      field,
      PRO_RECTORATE_MESSAGES[field],
    );
  }

  protected addProRectorate(formDirective: FormGroupDirective): void {
    this.proRectorateError.set('');
    this.proRectorateApiError.set(null);

    if (this.proRectorateForm.invalid) {
      this.proRectorateForm.markAllAsTouched();
      return;
    }

    const { name, proRectorName } = this.proRectorateForm.getRawValue();
    this.isAddingProRectorate.set(true);

    this.institutions
      .addProRectorate(this.id, name.trim(), proRectorName.trim())
      .pipe(finalize(() => this.isAddingProRectorate.set(false)))
      .subscribe({
        next: (institution) => {
          // resetForm também limpa o estado "enviado", que deixaria os campos vazios em erro.
          formDirective.resetForm();
          this.applySaved(institution, 'Pró-reitoria cadastrada.');
        },
        error: (error: HttpErrorResponse) => {
          this.proRectorateApiError.set(readApiError(error));
          this.proRectorateError.set(
            generalMessage(
              error,
              PRO_RECTORATE_FIELDS,
              'Não foi possível cadastrar a pró-reitoria. Tente novamente.',
            ),
          );
        },
      });
  }

  protected renameProRectorate(proRectorate: ProRectorate): void {
    this.prompt
      .ask({
        title: 'Renomear pró-reitoria',
        label: 'Nome da pró-reitoria',
        field: 'name',
        initialValue: proRectorate.name,
        maxLength: 150,
        confirmLabel: 'Salvar nome',
        requiredMessage: 'Informe o nome da pró-reitoria.',
        submit: (name) => this.institutions.renameProRectorate(this.id, proRectorate.id, name),
      })
      .subscribe((saved) => this.applySaved(saved, 'Pró-reitoria renomeada.'));
  }

  protected appointProRector(proRectorate: ProRectorate): void {
    this.prompt
      .ask({
        title: `Nomear pró-reitor da ${proRectorate.name}`,
        message: proRectorate.currentProRector
          ? `${proRectorate.currentProRector.name} passa para o histórico da pró-reitoria.`
          : undefined,
        label: 'Nome do pró-reitor',
        field: 'name',
        maxLength: 150,
        confirmLabel: 'Nomear pró-reitor',
        requiredMessage: 'Informe o nome do pró-reitor.',
        submit: (name) => this.institutions.appointProRector(this.id, proRectorate.id, name),
      })
      .subscribe((saved) => this.applySaved(saved, 'Pró-reitor nomeado.'));
  }

  protected deactivateProRectorate(proRectorate: ProRectorate): void {
    this.confirmation
      .confirm({
        title: `Inativar a ${proRectorate.name}?`,
        message: 'A pró-reitoria continua no histórico da IES, como inativa.',
        confirmLabel: 'Inativar pró-reitoria',
      })
      .subscribe((confirmed) => {
        if (confirmed) {
          this.run(
            this.institutions.deactivateProRectorate(this.id, proRectorate.id),
            'Pró-reitoria inativada.',
          );
        }
      });
  }

  private run(request: ReturnType<Institutions['deactivate']>, notice: string): void {
    this.actionError.set('');
    this.notice.set('');

    request.subscribe({
      next: (institution) => this.applySaved(institution, notice),
      error: (error: HttpErrorResponse) =>
        this.actionError.set(
          generalMessage(error, [], 'Não foi possível concluir a ação. Tente novamente.'),
        ),
    });
  }

  private applySaved(institution: InstitutionDetails | undefined, notice: string): void {
    if (!institution) {
      return;
    }

    this.institution.set(institution);
    this.actionError.set('');
    this.notice.set(notice);
  }
}
