import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { Alert } from '../../../../shared/components/alert/alert.component';
import { PageHeader } from '../../../../shared/components/page-header/page-header.component';
import { FieldErrors } from '../../../../shared/directives/field-errors.directive';
import { PhoneMask } from '../../../../shared/directives/phone-mask.directive';
import {
  fieldMessages,
  generalMessage,
  readApiError,
} from '../../../../shared/forms/field-messages';
import { ApiError } from '../../../../shared/models/api-error';
import { Institutions } from '../../services/institutions.service';

const FIELDS = ['acronym', 'name', 'centralEmail', 'centralPhone', 'rectorName'] as const;
type Field = (typeof FIELDS)[number];

const MESSAGES: Record<Field, Record<string, string>> = {
  acronym: { required: 'Informe a sigla.' },
  name: { required: 'Informe o nome.' },
  centralEmail: { required: 'Informe o e-mail central.', email: 'Informe um e-mail válido.' },
  centralPhone: { required: 'Informe o telefone central.' },
  rectorName: {},
};

/** Cadastro e edição de IES (RF004, RF007). Sem `id` na rota é cadastro. */
@Component({
  selector: 'app-institution-form',
  imports: [
    Alert,
    FieldErrors,
    MatButton,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    PageHeader,
    PhoneMask,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './institution-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstitutionForm implements OnInit {
  private readonly institutions = inject(Institutions);
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly id = this.route.snapshot.paramMap.get('id');
  protected readonly isEditing = this.id !== null;
  /** Para onde "Cancelar" volta: o detalhe na edição, a lista no cadastro. */
  protected readonly backLink = this.id
    ? ['/academic/instituicoes', this.id]
    : ['/academic/instituicoes'];

  protected readonly isLoading = signal(this.isEditing);
  protected readonly isSubmitting = signal(false);
  protected readonly loadError = signal('');
  protected readonly generalError = signal('');
  private readonly apiError = signal<ApiError | null>(null);

  protected readonly form = this.formBuilder.nonNullable.group({
    acronym: ['', [Validators.required]],
    name: ['', [Validators.required]],
    centralEmail: ['', [Validators.required, Validators.email]],
    centralPhone: ['', [Validators.required]],
    rectorName: [''],
  });

  ngOnInit(): void {
    if (!this.id) {
      return;
    }

    this.institutions
      .get(this.id)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (institution) =>
          this.form.patchValue({
            acronym: institution.acronym,
            name: institution.name,
            centralEmail: institution.centralEmail,
            centralPhone: institution.centralPhone,
          }),
        error: (error: HttpErrorResponse) =>
          this.loadError.set(
            generalMessage(error, [], 'Não foi possível carregar a IES. Tente novamente.'),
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

    const { rectorName, ...data } = this.trimmed();
    const request = this.id
      ? this.institutions.update(this.id, data)
      : this.institutions.create(rectorName ? { ...data, rectorName } : data);

    this.isSubmitting.set(true);

    request.pipe(finalize(() => this.isSubmitting.set(false))).subscribe({
      next: (institution) => void this.router.navigate(['/academic/instituicoes', institution.id]),
      error: (error: HttpErrorResponse) => {
        this.apiError.set(readApiError(error));
        this.generalError.set(
          generalMessage(error, FIELDS, 'Não foi possível salvar a IES. Tente novamente.'),
        );
      },
    });
  }

  private trimmed() {
    const value = this.form.getRawValue();

    return {
      acronym: value.acronym.trim(),
      name: value.name.trim(),
      centralEmail: value.centralEmail.trim(),
      centralPhone: value.centralPhone,
      rectorName: value.rectorName.trim(),
    };
  }
}
