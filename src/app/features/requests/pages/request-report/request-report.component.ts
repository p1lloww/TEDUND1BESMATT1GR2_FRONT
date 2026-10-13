import { DatePipe, formatDate } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import {
  MatDatepicker,
  MatDatepickerInput,
  MatDatepickerToggle,
} from '@angular/material/datepicker';
import { MatError, MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatProgressBar } from '@angular/material/progress-bar';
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
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';

import { Alert } from '../../../../shared/components/alert/alert.component';
import { PageHeader } from '../../../../shared/components/page-header/page-header.component';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge.component';
import { FieldErrors } from '../../../../shared/directives/field-errors.directive';
import { saveFile } from '../../../../shared/files/save-file';
import {
  fieldMessages,
  generalMessage,
  readApiError,
} from '../../../../shared/forms/field-messages';
import { ApiError, getFieldErrors } from '../../../../shared/models/api-error';
import { DatePtBrPipe } from '../../../../shared/pipes/date-pt-br.pipe';
import { TimePtBrPipe } from '../../../../shared/pipes/time-pt-br.pipe';
import { licenseTypeLabel, spaceTypeLabel } from '../../../spaces/models/space';
import { ReportAudience, RequestReport } from '../../models/request-report';
import { RequestReports } from '../../services/request-reports.service';

interface AudienceTexts {
  title: string;
  description: string;
  empty: string;
  /** Começo do nome do arquivo, igual ao que o back-end dá ao PDF. */
  filePrefix: string;
  requestColumns: string[];
}

const AUDIENCE_TEXTS: Readonly<Record<ReportAudience, AudienceTexts>> = {
  COLLABORATOR: {
    title: 'Relatório do centro acadêmico',
    description:
      'Espaços do seu centro acadêmico e as solicitações aprovadas e reprovadas deles, pela data da solicitação.',
    empty: 'Nenhuma solicitação analisada no período.',
    filePrefix: 'relatorio-colaborador',
    requestColumns: [
      'type',
      'space',
      'requester',
      'requestDate',
      'details',
      'status',
      'justification',
      'review',
    ],
  },
  USER: {
    title: 'Meu relatório',
    description:
      'Suas solicitações de espaço e de software, com status e justificativa, pela data da solicitação.',
    empty: 'Você não fez nenhuma solicitação no período.',
    filePrefix: 'relatorio-usuario',
    requestColumns: [
      'type',
      'space',
      'requestDate',
      'details',
      'status',
      'justification',
      'review',
    ],
  },
};

const PERIOD_FIELDS = ['from', 'to', 'period'] as const;
const DATE_MESSAGES = {
  matDatepickerParse: 'Informe a data como dd/mm/aaaa.',
  required: 'Informe a data.',
};

/**
 * Relatório por período do colaborador (RF037) ou do usuário (RF047), em tela e em PDF (RNF006).
 * O perfil vem da rota; o que entra no relatório e a validação do período são do back-end (D40).
 */
@Component({
  selector: 'app-request-report',
  imports: [
    Alert,
    DatePipe,
    DatePtBrPipe,
    FieldErrors,
    MatButton,
    MatCell,
    MatCellDef,
    MatColumnDef,
    MatDatepicker,
    MatDatepickerInput,
    MatDatepickerToggle,
    MatError,
    MatFormField,
    MatHeaderCell,
    MatHeaderCellDef,
    MatHeaderRow,
    MatHeaderRowDef,
    MatInput,
    MatLabel,
    MatNoDataRow,
    MatProgressBar,
    MatRow,
    MatRowDef,
    MatSuffix,
    MatTable,
    PageHeader,
    ReactiveFormsModule,
    StatusBadge,
    TimePtBrPipe,
  ],
  styleUrl: './request-report.component.scss',
  templateUrl: './request-report.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestReportPage implements OnInit {
  private readonly reports = inject(RequestReports);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly audience = inject(ActivatedRoute).snapshot.data['audience'] as ReportAudience;
  protected readonly texts = AUDIENCE_TEXTS[this.audience];
  protected readonly spaceColumns = [
    'space',
    'type',
    'description',
    'capacity',
    'location',
    'registeredAt',
    'status',
  ];
  protected readonly spaceTypeLabel = spaceTypeLabel;
  protected readonly licenseTypeLabel = licenseTypeLabel;

  /** Começa no mês corrente, até hoje. */
  protected readonly period = this.formBuilder.group({
    from: [startOfMonth(new Date()) as Date | null, Validators.required],
    to: [new Date() as Date | null, Validators.required],
  });

  protected readonly report = signal<RequestReport | null>(null);
  protected readonly isLoading = signal(false);
  protected readonly isDownloading = signal(false);
  protected readonly error = signal('');
  protected readonly apiError = signal<ApiError | null>(null);

  ngOnInit(): void {
    this.generate();
  }

  protected dateErrors(field: 'from' | 'to'): string[] {
    const messages = fieldMessages(
      this.period.controls[field],
      this.apiError(),
      field,
      DATE_MESSAGES,
    );

    // O back-end responde em "period" quando falta uma das datas.
    return field === 'from'
      ? [...messages, ...getFieldErrors(this.apiError(), 'period')]
      : messages;
  }

  protected generate(): void {
    this.period.markAllAsTouched();

    if (this.period.invalid || this.isLoading()) {
      return;
    }

    const { from, to } = this.period.getRawValue();

    this.isLoading.set(true);
    this.error.set('');
    this.apiError.set(null);

    this.reports
      .load(this.audience, toIsoDate(from), toIsoDate(to))
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (report) => this.report.set(report),
        error: (error: HttpErrorResponse) => {
          // O relatório anterior sai da tela: ele não é o do período que ficou no filtro.
          this.report.set(null);
          this.apiError.set(readApiError(error));
          this.error.set(
            generalMessage(
              error,
              PERIOD_FIELDS,
              'Não foi possível gerar o relatório. Tente novamente.',
            ),
          );
        },
      });
  }

  /** O PDF é o do relatório que está na tela, e não o do período ainda digitado no filtro. */
  protected download(): void {
    const report = this.report();

    if (!report || this.isDownloading()) {
      return;
    }

    this.isDownloading.set(true);
    this.error.set('');

    this.reports
      .pdf(this.audience, report.from, report.to)
      .pipe(finalize(() => this.isDownloading.set(false)))
      .subscribe({
        next: (file) =>
          saveFile(file, `${this.texts.filePrefix}-${report.from}-a-${report.to}.pdf`),
        error: (error: HttpErrorResponse) =>
          this.error.set(
            generalMessage(error, [], 'Não foi possível baixar o PDF. Tente novamente.'),
          ),
      });
  }
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function toIsoDate(date: Date | null): string {
  return date ? formatDate(date, 'yyyy-MM-dd', 'en-US') : '';
}
