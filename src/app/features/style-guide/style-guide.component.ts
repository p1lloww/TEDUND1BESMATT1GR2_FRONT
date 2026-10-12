import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import {
  MatDatepicker,
  MatDatepickerInput,
  MatDatepickerToggle,
} from '@angular/material/datepicker';
import { MatError, MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatPaginator } from '@angular/material/paginator';
import { MatOption, MatSelect } from '@angular/material/select';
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

import { Alert } from '../../shared/components/alert/alert.component';
import { Confirmation } from '../../shared/components/confirmation-dialog/confirmation.service';
import { PageHeader } from '../../shared/components/page-header/page-header.component';
import { StatusBadge } from '../../shared/components/status-badge/status-badge.component';
import { FieldErrors } from '../../shared/directives/field-errors.directive';

interface ExampleRequest {
  space: string;
  detail: string;
  date: string;
  time: string;
  requester: string;
  status: string;
  statusLabel: string;
}

/**
 * Guia de estilo vivo: os padrões de tela do SCEA montados com os componentes reais.
 * Só existe em desenvolvimento (rota /guia-de-estilo). Os dados são fictícios.
 */
@Component({
  selector: 'app-style-guide',
  imports: [
    Alert,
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
    MatHint,
    MatInput,
    MatLabel,
    MatOption,
    MatPaginator,
    MatRow,
    MatRowDef,
    MatSelect,
    MatSuffix,
    MatTable,
    PageHeader,
    ReactiveFormsModule,
    StatusBadge,
  ],
  templateUrl: './style-guide.component.html',
  styleUrl: './style-guide.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StyleGuide {
  private readonly confirmation = inject(Confirmation);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly columns = ['space', 'date', 'requester', 'status', 'actions'];

  protected readonly requests: ExampleRequest[] = [
    {
      space: 'Laboratório de Informática 3',
      detail: 'Laboratório · 40 lugares',
      date: '13/10/2026',
      time: '07:00 às 09:30',
      requester: 'Maria Souza',
      status: 'PENDING',
      statusLabel: 'Pendente',
    },
    {
      space: 'Auditório Central',
      detail: 'Auditório · 220 lugares',
      date: '14/10/2026',
      time: '19:00 às 21:40',
      requester: 'João Santana',
      status: 'APPROVED',
      statusLabel: 'Aprovada',
    },
    {
      space: 'Sala 204',
      detail: 'Sala · 35 lugares',
      date: '15/10/2026',
      time: '13:30 às 15:10',
      requester: 'Ana Ribeiro',
      status: 'REJECTED',
      statusLabel: 'Reprovada',
    },
    {
      space: 'Laboratório de Redes',
      detail: 'Laboratório · 24 lugares',
      date: '16/10/2026',
      time: '08:20 às 10:00',
      requester: 'Carlos Lima',
      status: 'FINISHED',
      statusLabel: 'Finalizada',
    },
  ];

  protected readonly statuses = [
    { code: 'PENDING', label: 'Pendente' },
    { code: 'APPROVED', label: 'Aprovada' },
    { code: 'REJECTED', label: 'Reprovada' },
    { code: 'CANCELED', label: 'Cancelada' },
    { code: 'FINISHED', label: 'Finalizada' },
    { code: 'INSTALLED', label: 'Instalada' },
    { code: 'ACTIVE', label: 'Ativo' },
    { code: 'INACTIVE', label: 'Inativo' },
  ];

  protected readonly form = this.formBuilder.nonNullable.group({
    name: ['Laboratório de Informática 3', [Validators.required]],
    type: ['LABORATORY'],
    email: ['maria.souza@ucsal'],
    date: [new Date(2026, 9, 13)],
    notes: [''],
  });

  /** Simula a mensagem que o back-end devolveria para o campo. */
  protected readonly emailErrors = signal([
    'Informe um e-mail válido, como nome@instituicao.edu.br.',
  ]);

  protected readonly lastAnswer = signal('');

  protected confirmDeactivation(): void {
    this.confirmation
      .confirm({
        title: 'Inativar o Laboratório de Informática 3?',
        message:
          'Este espaço tem 2 reservas aprovadas a partir de hoje. Elas continuam valendo, mas o espaço deixa de receber novas solicitações.',
        confirmLabel: 'Inativar espaço',
      })
      .subscribe((confirmed) =>
        this.lastAnswer.set(confirmed ? 'Você confirmou.' : 'Você desistiu.'),
      );
  }
}
