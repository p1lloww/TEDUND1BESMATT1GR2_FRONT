import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatOption, MatSelect } from '@angular/material/select';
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
import { DatePtBrPipe } from '../../../../shared/pipes/date-pt-br.pipe';
import { TimePtBrPipe } from '../../../../shared/pipes/time-pt-br.pipe';
import { SoftwareEditor } from '../../components/software-dialog/software-editor.service';
import {
  AffectedReservation,
  ComputerLab,
  ComputerType,
  InstalledSoftware,
  licenseTypeLabel,
  Space,
  SpaceDeactivation,
  spaceStatusLabel,
  spaceTypeLabel,
} from '../../models/space';
import { Spaces } from '../../services/spaces.service';

const dates = new DatePtBrPipe();
const times = new TimePtBrPipe();

function describeReservation(reservation: AffectedReservation): string {
  const period = `${dates.transform(reservation.usageDate)}, ${times.transform(reservation.startTime)} às ${times.transform(reservation.endTime)}`;

  return reservation.requesterName ? `${period}, ${reservation.requesterName}` : period;
}

/** "1 reserva aprovada ... continua aprovada" ou "2 reservas aprovadas ... continuam aprovadas". */
function keptReservations(count: number, where: string): string {
  return count === 1
    ? `1 reserva aprovada ${where} continua aprovada`
    : `${count} reservas aprovadas ${where} continuam aprovadas`;
}

/**
 * Página de um espaço: dados, inativação com motivo (RF029) e, no laboratório, o tipo de
 * computador e os softwares instalados (RF026, RF027).
 */
@Component({
  selector: 'app-space-details',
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
    MatLabel,
    MatNoDataRow,
    MatOption,
    MatRow,
    MatRowDef,
    MatSelect,
    MatTable,
    PageHeader,
    ReactiveFormsModule,
    RouterLink,
    StatusBadge,
  ],
  templateUrl: './space-details.component.html',
  styleUrl: './space-details.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpaceDetailsPage implements OnInit {
  private readonly spaces = inject(Spaces);
  private readonly confirmation = inject(Confirmation);
  private readonly prompt = inject(Prompt);
  private readonly softwareEditor = inject(SoftwareEditor);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  protected readonly softwareColumns = [
    'name',
    'licenseType',
    'purpose',
    'subjects',
    'installedAt',
    'actions',
  ];
  protected readonly typeLabel = spaceTypeLabel;
  protected readonly statusLabel = spaceStatusLabel;
  protected readonly licenseLabel = licenseTypeLabel;

  protected readonly space = signal<Space | null>(null);
  protected readonly loadError = signal('');
  /** Recusa de uma ação da página (a inativação confirmada). */
  protected readonly actionError = signal('');
  protected readonly notice = signal('');

  /** null enquanto o laboratório não foi marcado como de informática. */
  protected readonly lab = signal<ComputerLab | null>(null);
  protected readonly isLabLoaded = signal(false);
  protected readonly labError = signal('');
  protected readonly isSavingType = signal(false);
  private readonly typeApiError = signal<ApiError | null>(null);
  private readonly activeTypes = signal<ComputerType[]>([]);

  protected readonly typeControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });

  // O <form> precisa de um grupo para o Angular emitir o ngSubmit.
  protected readonly typeForm = new FormGroup({ computerTypeId: this.typeControl });

  /** Os tipos ativos e o tipo atual do laboratório, que pode ter sido inativado depois. */
  protected readonly typeOptions = computed(() => {
    const lab = this.lab();
    const types = this.activeTypes().map((type) => ({ id: type.id, name: type.name }));

    return lab && !types.some((type) => type.id === lab.computerTypeId)
      ? [{ id: lab.computerTypeId, name: `${lab.computerTypeName} (inativo)` }, ...types]
      : types;
  });

  protected readonly software = signal<InstalledSoftware[]>([]);
  protected readonly softwareError = signal('');

  ngOnInit(): void {
    this.spaces.get(this.id).subscribe({
      next: (space) => {
        this.space.set(space);

        if (space.type === 'LABORATORY') {
          this.loadLab(space);
        }
      },
      error: (error: HttpErrorResponse) =>
        this.loadError.set(
          generalMessage(error, [], 'Não foi possível carregar o espaço. Tente novamente.'),
        ),
    });
  }

  /**
   * Inativação em duas etapas (D10, D38): o motivo vai primeiro sem confirmação, o back-end
   * devolve as reservas afetadas e só a confirmação da pessoa inativa o espaço.
   */
  protected deactivate(space: Space): void {
    let reason = '';

    this.prompt
      .ask<SpaceDeactivation>({
        title: `Inativar ${space.acronym}?`,
        message:
          'Informe o motivo que inviabiliza o uso do espaço (manutenção, desativação etc.). ' +
          'Antes de inativar, você verá as reservas afetadas.',
        label: 'Motivo da inativação',
        field: 'reason',
        maxLength: 300,
        multiline: true,
        tone: 'danger',
        confirmLabel: 'Continuar',
        requiredMessage: 'Informe o motivo da inativação.',
        submit: (value) => {
          reason = value;
          return this.spaces.deactivate(this.id, value, false);
        },
      })
      .subscribe((preview) => {
        if (preview) {
          this.confirmDeactivation(space, reason, preview.affectedReservations);
        }
      });
  }

  protected typeErrors(): string[] {
    return fieldMessages(this.typeControl, this.typeApiError(), 'computerTypeId', {
      required: 'Escolha o tipo de computador.',
    });
  }

  protected saveComputerType(): void {
    this.labError.set('');
    this.typeApiError.set(null);
    this.notice.set('');

    if (this.typeControl.invalid) {
      this.typeControl.markAsTouched();
      return;
    }

    const wasComputerLab = this.lab() !== null;
    this.isSavingType.set(true);

    this.spaces
      .setComputerType(this.id, this.typeControl.value)
      .pipe(finalize(() => this.isSavingType.set(false)))
      .subscribe({
        next: (lab) => {
          this.lab.set(lab);
          this.notice.set(
            wasComputerLab
              ? 'Tipo de computador alterado.'
              : 'Espaço marcado como laboratório de informática.',
          );

          if (!wasComputerLab) {
            this.loadSoftware();
          }
        },
        error: (error: HttpErrorResponse) => {
          this.typeApiError.set(readApiError(error));
          this.labError.set(
            generalMessage(
              error,
              ['computerTypeId'],
              'Não foi possível salvar o tipo de computador. Tente novamente.',
            ),
          );
        },
      });
  }

  protected registerSoftware(): void {
    this.softwareEditor
      .open(this.id)
      .subscribe((saved) => this.applySoftware(saved, 'Software registrado.'));
  }

  protected editSoftware(software: InstalledSoftware): void {
    this.softwareEditor
      .open(this.id, software)
      .subscribe((saved) => this.applySoftware(saved, 'Software alterado.'));
  }

  private confirmDeactivation(space: Space, reason: string, affected: AffectedReservation[]): void {
    this.confirmation
      .confirm({
        title: `Inativar ${space.name}?`,
        message: affected.length
          ? `${keptReservations(affected.length, 'de hoje em diante neste espaço')} depois da ` +
            'inativação: avise os solicitantes.'
          : 'Nenhuma reserva aprovada de hoje em diante usa este espaço. ' +
            'Ele deixa de receber novas solicitações.',
        details: affected.map(describeReservation),
        confirmLabel: 'Inativar espaço',
      })
      .subscribe((confirmed) => {
        if (!confirmed) {
          return;
        }

        this.actionError.set('');
        this.notice.set('');

        this.spaces.deactivate(this.id, reason, true).subscribe({
          next: (result) => {
            const kept = result.affectedReservations.length;

            this.space.set(result.space);
            this.notice.set(
              kept
                ? `Espaço inativado. ${keptReservations(kept, 'neste espaço')}: avise os solicitantes.`
                : 'Espaço inativado.',
            );
          },
          error: (error: HttpErrorResponse) =>
            this.actionError.set(
              generalMessage(error, [], 'Não foi possível inativar o espaço. Tente novamente.'),
            ),
        });
      });
  }

  private loadLab(space: Space): void {
    this.spaces.computerLab(this.id).subscribe({
      next: (lab) => {
        this.lab.set(lab);
        this.typeControl.setValue(lab?.computerTypeId ?? '');
        this.isLabLoaded.set(true);

        if (lab) {
          this.loadSoftware();
        }
      },
      error: (error: HttpErrorResponse) =>
        this.labError.set(
          generalMessage(
            error,
            [],
            'Não foi possível carregar os dados do laboratório. Tente novamente.',
          ),
        ),
    });

    // Espaço inativo não recebe tipo de computador; a lista só serve ao formulário.
    if (space.status === 'ACTIVE') {
      this.spaces.activeComputerTypes().subscribe({
        next: (types) => this.activeTypes.set(types),
        error: () => this.activeTypes.set([]),
      });
    }
  }

  private loadSoftware(): void {
    this.softwareError.set('');

    this.spaces.software(this.id).subscribe({
      next: (software) => this.software.set(software),
      error: (error: HttpErrorResponse) =>
        this.softwareError.set(
          generalMessage(error, [], 'Não foi possível carregar os softwares. Tente novamente.'),
        ),
    });
  }

  private applySoftware(saved: InstalledSoftware | undefined, notice: string): void {
    if (!saved) {
      return;
    }

    this.notice.set(notice);
    // O back-end devolve a lista ordenada pelo nome.
    this.loadSoftware();
  }
}
