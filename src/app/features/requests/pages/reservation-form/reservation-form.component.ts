import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import {
  MatDatepicker,
  MatDatepickerInput,
  MatDatepickerToggle,
} from '@angular/material/datepicker';
import { MatError, MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import {
  MatTimepicker,
  MatTimepickerInput,
  MatTimepickerToggle,
} from '@angular/material/timepicker';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, forkJoin, of } from 'rxjs';

import { Alert } from '../../../../shared/components/alert/alert.component';
import { fromIsoDate, fromIsoTime, toIsoDate, toIsoTime } from '../../../../shared/dates/iso-date';
import { PageHeader } from '../../../../shared/components/page-header/page-header.component';
import { FieldErrors } from '../../../../shared/directives/field-errors.directive';
import {
  fieldMessages,
  generalMessage,
  readApiError,
} from '../../../../shared/forms/field-messages';
import { ApiError } from '../../../../shared/models/api-error';
import { MyReservation } from '../../models/reservation';
import { Reservations } from '../../services/reservations.service';

const TIME_FORMAT = 'Informe a hora como hh:mm, de 00:00 a 23:59.';
const FIELDS = ['spaceId', 'usageDate', 'startTime', 'endTime'] as const;
type Field = (typeof FIELDS)[number];

const MESSAGES: Record<Field, Record<string, string>> = {
  spaceId: { required: 'Escolha o espaço.' },
  usageDate: {
    matDatepickerParse: 'Informe a data como dd/mm/aaaa.',
    required: 'Informe a data de uso.',
  },
  startTime: { matTimepickerParse: TIME_FORMAT, required: 'Informe a hora inicial.' },
  endTime: { matTimepickerParse: TIME_FORMAT, required: 'Informe a hora final.' },
};

interface SpaceOption {
  id: string;
  label: string;
}

/** Cadastro e edição de reserva (RF039, RF040). Sem `id` na rota é cadastro. */
@Component({
  selector: 'app-reservation-form',
  imports: [
    Alert,
    FieldErrors,
    MatButton,
    MatDatepicker,
    MatDatepickerInput,
    MatDatepickerToggle,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    MatOption,
    MatSelect,
    MatSuffix,
    MatTimepicker,
    MatTimepickerInput,
    MatTimepickerToggle,
    PageHeader,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './reservation-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReservationForm implements OnInit {
  private readonly reservations = inject(Reservations);
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly id = this.route.snapshot.paramMap.get('id');
  protected readonly isEditing = this.id !== null;

  protected readonly isLoading = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly loadError = signal('');
  protected readonly generalError = signal('');
  protected readonly lockedStatus = signal('');
  protected readonly spaceOptions = signal<SpaceOption[]>([]);
  private readonly apiError = signal<ApiError | null>(null);

  protected readonly form = this.formBuilder.nonNullable.group({
    spaceId: ['', [Validators.required]],
    usageDate: [null as Date | null, [Validators.required]],
    startTime: [null as Date | null, [Validators.required]],
    endTime: [null as Date | null, [Validators.required]],
  });

  ngOnInit(): void {
    forkJoin({
      spaces: this.reservations.spaces(),
      requests: this.id ? this.reservations.mine() : of([] as MyReservation[]),
    })
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: ({ spaces, requests }) => {
          const options = spaces.map((space) => ({
            id: space.id,
            label: `${space.acronym} · ${space.name}`,
          }));

          if (this.id) {
            const request = requests.find((item) => item.id === this.id);

            if (!request) {
              this.loadError.set('Solicitação de reserva não encontrada.');
              return;
            }

            this.fill(request, options);
          } else {
            this.prefill(options);
          }

          this.spaceOptions.set(options);
        },
        error: (error: HttpErrorResponse) =>
          this.loadError.set(
            generalMessage(error, [], 'Não foi possível carregar o formulário. Tente novamente.'),
          ),
      });
  }

  protected errors(field: Field): string[] {
    return fieldMessages(this.form.controls[field], this.apiError(), field, MESSAGES[field]);
  }

  protected submit(): void {
    this.generalError.set('');
    this.apiError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    const data = {
      ...values,
      usageDate: toIsoDate(values.usageDate),
      startTime: toIsoTime(values.startTime),
      endTime: toIsoTime(values.endTime),
    };
    const request = this.id
      ? this.reservations.update(this.id, data)
      : this.reservations.create(data);

    this.isSubmitting.set(true);
    request.pipe(finalize(() => this.isSubmitting.set(false))).subscribe({
      next: () => void this.router.navigate(['/requests/reservations']),
      error: (error: HttpErrorResponse) => {
        this.apiError.set(readApiError(error));
        this.generalError.set(
          generalMessage(error, FIELDS, 'Não foi possível salvar a reserva. Tente novamente.'),
        );
      },
    });
  }

  /** Vindo da consulta de espaços (RF038), o cadastro já abre com o espaço e o período escolhidos. */
  private prefill(spaces: SpaceOption[]): void {
    const query = this.route.snapshot.queryParamMap;
    const spaceId = query.get('spaceId') ?? '';

    this.form.patchValue({
      spaceId: spaces.some((space) => space.id === spaceId) ? spaceId : '',
      usageDate: fromIsoDate(query.get('usageDate')),
      startTime: fromIsoTime(query.get('startTime')),
      endTime: fromIsoTime(query.get('endTime')),
    });
  }

  private fill(request: MyReservation, spaces: SpaceOption[]): void {
    if (request.status !== 'PENDING') {
      this.lockedStatus.set(request.statusLabel);
      return;
    }

    // O espaço que foi inativado sai da consulta; o back-end é quem o recusa ao salvar.
    if (!spaces.some((space) => space.id === request.spaceId)) {
      spaces.unshift({ id: request.spaceId, label: 'Espaço indisponível' });
    }

    this.form.setValue({
      spaceId: request.spaceId,
      usageDate: fromIsoDate(request.usageDate),
      startTime: fromIsoTime(request.startTime),
      endTime: fromIsoTime(request.endTime),
    });
  }
}
