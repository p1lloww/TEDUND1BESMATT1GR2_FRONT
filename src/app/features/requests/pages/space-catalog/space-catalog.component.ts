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
  MatTimepicker,
  MatTimepickerInput,
  MatTimepickerToggle,
} from '@angular/material/timepicker';
import { Params, RouterLink } from '@angular/router';
import { finalize, forkJoin, map, Observable, of, switchMap } from 'rxjs';

import { Alert } from '../../../../shared/components/alert/alert.component';
import { toIsoDate, toIsoTime } from '../../../../shared/dates/iso-date';
import { PageHeader } from '../../../../shared/components/page-header/page-header.component';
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
import { licenseTypeLabel, spaceTypeLabel } from '../../../spaces/models/space';
import { AvailabilityQuery, CatalogSpaceDetails } from '../../models/space-catalog';
import { SpaceCatalog } from '../../services/space-catalog.service';

const TIME_FORMAT = 'Informe a hora como hh:mm, de 00:00 a 23:59.';
const FIELDS = ['date', 'startTime', 'endTime'] as const;
type Field = (typeof FIELDS)[number];

const MESSAGES: Record<Field, Record<string, string>> = {
  date: { matDatepickerParse: 'Informe a data como dd/mm/aaaa.', required: 'Informe a data.' },
  startTime: { matTimepickerParse: TIME_FORMAT, required: 'Informe a hora inicial.' },
  endTime: { matTimepickerParse: TIME_FORMAT, required: 'Informe a hora final.' },
};

/** Resultado de uma consulta: a data e a faixa pedidas e a resposta de cada espaço. */
interface AvailabilityResult {
  query: AvailabilityQuery;
  bySpace: ReadonlyMap<string, boolean>;
}

/**
 * Consulta dos espaços ativos da IES do usuário, com recursos e períodos reservados, e da
 * disponibilidade em uma data e faixa de horário (RF038, D01).
 */
@Component({
  selector: 'app-space-catalog',
  imports: [
    Alert,
    DatePtBrPipe,
    FieldErrors,
    MatButton,
    MatDatepicker,
    MatDatepickerInput,
    MatDatepickerToggle,
    MatError,
    MatFormField,
    MatInput,
    MatLabel,
    MatSuffix,
    MatTimepicker,
    MatTimepickerInput,
    MatTimepickerToggle,
    MatProgressBar,
    PageHeader,
    ReactiveFormsModule,
    RouterLink,
    StatusBadge,
    TimePtBrPipe,
  ],
  templateUrl: './space-catalog.component.html',
  styleUrl: './space-catalog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpaceCatalogPage implements OnInit {
  private readonly catalog = inject(SpaceCatalog);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly spaceTypeLabel = spaceTypeLabel;
  protected readonly licenseTypeLabel = licenseTypeLabel;

  protected readonly isLoading = signal(true);
  protected readonly error = signal('');
  protected readonly spaces = signal<CatalogSpaceDetails[]>([]);
  protected readonly result = signal<AvailabilityResult | null>(null);
  private readonly apiError = signal<ApiError | null>(null);

  protected readonly form = this.formBuilder.nonNullable.group({
    date: [null as Date | null, [Validators.required]],
    startTime: [null as Date | null, [Validators.required]],
    endTime: [null as Date | null, [Validators.required]],
  });

  ngOnInit(): void {
    this.load(this.catalog.list().pipe(map((spaces) => ({ spaces, result: null }))));
  }

  protected errors(field: Field): string[] {
    return fieldMessages(this.form.controls[field], this.apiError(), field, MESSAGES[field]);
  }

  /** Os períodos do dia pesquisado e, para cada espaço, a resposta do back-end (RN020). */
  protected search(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    const query: AvailabilityQuery = {
      date: toIsoDate(values.date),
      startTime: toIsoTime(values.startTime),
      endTime: toIsoTime(values.endTime),
    };

    this.load(
      this.catalog
        .list(query.date, query.date)
        .pipe(
          switchMap((spaces) =>
            this.availabilityOf(spaces, query).pipe(
              map((bySpace) => ({ spaces, result: { query, bySpace } })),
            ),
          ),
        ),
    );
  }

  protected clear(): void {
    this.form.reset();
    this.ngOnInit();
  }

  /** O que a tela de nova reserva recebe já preenchido. */
  protected reservationParams(space: CatalogSpaceDetails): Params {
    const query = this.result()?.query;

    return query
      ? {
          spaceId: space.id,
          usageDate: query.date,
          startTime: query.startTime,
          endTime: query.endTime,
        }
      : { spaceId: space.id };
  }

  private availabilityOf(
    spaces: CatalogSpaceDetails[],
    query: AvailabilityQuery,
  ): Observable<ReadonlyMap<string, boolean>> {
    if (!spaces.length) {
      return of(new Map<string, boolean>());
    }

    return forkJoin(spaces.map((space) => this.catalog.availability(space.id, query))).pipe(
      map((answers) => new Map(answers.map((answer) => [answer.spaceId, answer.available]))),
    );
  }

  private load(
    request: Observable<{ spaces: CatalogSpaceDetails[]; result: AvailabilityResult | null }>,
  ): void {
    this.error.set('');
    this.apiError.set(null);
    this.isLoading.set(true);

    request.pipe(finalize(() => this.isLoading.set(false))).subscribe({
      next: ({ spaces, result }) => {
        this.spaces.set(spaces);
        this.result.set(result);
      },
      error: (error: HttpErrorResponse) => {
        this.apiError.set(readApiError(error));
        this.error.set(
          generalMessage(error, FIELDS, 'Não foi possível consultar os espaços. Tente novamente.'),
        );
      },
    });
  }
}
