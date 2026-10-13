import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { Alert } from '../../../../shared/components/alert/alert.component';
import { PageHeader } from '../../../../shared/components/page-header/page-header.component';
import { FieldErrors } from '../../../../shared/directives/field-errors.directive';
import {
  fieldMessages,
  generalMessage,
  readApiError,
} from '../../../../shared/forms/field-messages';
import { ApiError } from '../../../../shared/models/api-error';
import { SPACE_TYPE_OPTIONS, SpaceType, spaceTypeLabel } from '../../models/space';
import { Spaces } from '../../services/spaces.service';

const FIELDS = ['acronym', 'name', 'type', 'description', 'capacity', 'location'] as const;
type Field = (typeof FIELDS)[number];

const MESSAGES: Record<Field, Record<string, string>> = {
  acronym: { required: 'Informe a sigla.' },
  name: { required: 'Informe o nome.' },
  type: { required: 'Escolha o tipo do espaço.' },
  description: {},
  capacity: { required: 'Informe a capacidade.' },
  location: { required: 'Informe a localização.' },
};

/** Cadastro e edição de espaço (RF025, RF028). Sem `id` na rota é cadastro. */
@Component({
  selector: 'app-space-form',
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
  templateUrl: './space-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpaceForm implements OnInit {
  private readonly spaces = inject(Spaces);
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly id = this.route.snapshot.paramMap.get('id');
  protected readonly isEditing = this.id !== null;
  protected readonly backLink = this.id ? ['/spaces', this.id] : ['/spaces'];
  protected readonly typeOptions = SPACE_TYPE_OPTIONS;

  protected readonly isLoading = signal(this.isEditing);
  protected readonly isSubmitting = signal(false);
  protected readonly loadError = signal('');
  protected readonly generalError = signal('');
  private readonly apiError = signal<ApiError | null>(null);

  /** Na edição: o tipo do espaço, só para leitura (D29). */
  protected readonly typeName = signal('');

  protected readonly form = this.formBuilder.nonNullable.group({
    acronym: ['', [Validators.required]],
    name: ['', [Validators.required]],
    type: ['' as SpaceType | '', [Validators.required]],
    description: [''],
    capacity: [null as number | null, [Validators.required]],
    location: ['', [Validators.required]],
  });

  ngOnInit(): void {
    if (this.id) {
      this.loadSpace(this.id);
    }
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
      name: value.name.trim(),
      description: value.description.trim(),
      capacity: value.capacity as number,
      location: value.location.trim(),
    };
    const request = this.id
      ? this.spaces.update(this.id, data)
      : this.spaces.create({ ...data, type: value.type as SpaceType });

    this.isSubmitting.set(true);

    request.pipe(finalize(() => this.isSubmitting.set(false))).subscribe({
      next: (space) => void this.router.navigate(['/spaces', space.id]),
      error: (error: HttpErrorResponse) => {
        this.apiError.set(readApiError(error));
        this.generalError.set(
          generalMessage(error, FIELDS, 'Não foi possível salvar o espaço. Tente novamente.'),
        );
      },
    });
  }

  private loadSpace(id: string): void {
    this.spaces
      .get(id)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (space) => {
          this.typeName.set(spaceTypeLabel(space.type));
          this.form.patchValue({
            acronym: space.acronym,
            name: space.name,
            type: space.type,
            description: space.description ?? '',
            capacity: space.capacity,
            location: space.location,
          });
        },
        error: (error: HttpErrorResponse) =>
          this.loadError.set(
            generalMessage(error, [], 'Não foi possível carregar o espaço. Tente novamente.'),
          ),
      });
  }
}
