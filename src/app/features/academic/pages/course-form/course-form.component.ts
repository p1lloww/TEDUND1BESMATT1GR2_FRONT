import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, forkJoin, Observable, of } from 'rxjs';

import { Alert } from '../../../../shared/components/alert/alert.component';
import { PageHeader } from '../../../../shared/components/page-header/page-header.component';
import { FieldErrors } from '../../../../shared/directives/field-errors.directive';
import {
  fieldMessages,
  generalMessage,
  readApiError,
} from '../../../../shared/forms/field-messages';
import { ApiError } from '../../../../shared/models/api-error';
import { PageResponse } from '../../../../shared/models/page';
import { AcademicCenter, Course, Shift } from '../../models/academic';
import { AcademicCenters } from '../../services/academic-centers.service';
import { Courses } from '../../services/courses.service';

/** Quantos CAs o campo oferece; é o tamanho máximo de página do back-end. */
const CENTER_OPTIONS_LIMIT = 100;

const FIELDS = ['centerId', 'acronym', 'description', 'shiftIds'] as const;
type Field = (typeof FIELDS)[number];

const MESSAGES: Record<Field, Record<string, string>> = {
  centerId: { required: 'Escolha o CA.' },
  acronym: { required: 'Informe a sigla.' },
  description: { required: 'Informe o nome do curso.' },
  shiftIds: { required: 'Escolha ao menos um turno.' },
};

/** Cadastro e edição de curso (RF012, RF013). Sem `id` na rota é cadastro. */
@Component({
  selector: 'app-course-form',
  imports: [
    Alert,
    FieldErrors,
    MatButton,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    MatOption,
    MatSelect,
    PageHeader,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './course-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseForm implements OnInit {
  private readonly courses = inject(Courses);
  private readonly centers = inject(AcademicCenters);
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly id = this.route.snapshot.paramMap.get('id');
  protected readonly isEditing = this.id !== null;
  protected readonly backLink = this.id ? ['/academic/courses', this.id] : ['/academic/courses'];

  protected readonly isLoading = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly loadError = signal('');
  protected readonly generalError = signal('');
  private readonly apiError = signal<ApiError | null>(null);

  /** No cadastro: os CAs ativos para escolher. */
  protected readonly centerOptions = signal<AcademicCenter[]>([]);
  /** Na edição: o CA do curso, só para leitura. */
  protected readonly centerName = signal('');
  /** Turnos ativos e, na edição, também os que o curso já oferta, mesmo inativados depois. */
  protected readonly shiftOptions = signal<Shift[]>([]);

  protected readonly form = this.formBuilder.nonNullable.group({
    centerId: ['', [Validators.required]],
    acronym: ['', [Validators.required]],
    description: ['', [Validators.required]],
    shiftIds: [[] as string[], [Validators.required]],
  });

  ngOnInit(): void {
    const course$: Observable<Course | null> = this.id ? this.courses.get(this.id) : of(null);
    const centers$: Observable<PageResponse<AcademicCenter> | null> = this.id
      ? of(null)
      : this.centers.search({ status: 'ACTIVE' }, 0, CENTER_OPTIONS_LIMIT);

    forkJoin({ course: course$, centers: centers$, shifts: this.courses.activeShifts() })
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: ({ course, centers, shifts }) => {
          this.centerOptions.set(centers?.content ?? []);
          this.shiftOptions.set(course ? withCourseShifts(shifts, course.shifts) : shifts);

          if (course) {
            this.centerName.set(course.centerName);
            this.form.patchValue({
              centerId: course.centerId,
              acronym: course.acronym,
              description: course.description,
              shiftIds: course.shifts.map((shift) => shift.id),
            });
          }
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

    const value = this.form.getRawValue();
    const data = {
      acronym: value.acronym.trim(),
      description: value.description.trim(),
      shiftIds: value.shiftIds,
    };
    const request = this.id
      ? this.courses.update(this.id, data)
      : this.courses.create({ ...data, centerId: value.centerId });

    this.isSubmitting.set(true);

    request.pipe(finalize(() => this.isSubmitting.set(false))).subscribe({
      next: (course) => void this.router.navigate(['/academic/courses', course.id]),
      error: (error: HttpErrorResponse) => {
        this.apiError.set(readApiError(error));
        this.generalError.set(
          generalMessage(error, FIELDS, 'Não foi possível salvar o curso. Tente novamente.'),
        );
      },
    });
  }
}

/** Os turnos ativos mais os que o curso já oferta, para a edição não perder um turno inativado. */
function withCourseShifts(active: Shift[], offered: Shift[]): Shift[] {
  const missing = offered.filter((shift) => !active.some((option) => option.id === shift.id));

  return [...active, ...missing];
}
