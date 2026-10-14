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
import { PhoneMask } from '../../../../shared/directives/phone-mask.directive';
import {
  fieldMessages,
  generalMessage,
  readApiError,
} from '../../../../shared/forms/field-messages';
import { ApiError } from '../../../../shared/models/api-error';
import { InstitutionSummary } from '../../models/academic';
import { AcademicCenters } from '../../services/academic-centers.service';
import { Institutions } from '../../services/institutions.service';

/** Quantas IES o campo oferece; é o tamanho máximo de página do back-end. */
const INSTITUTION_OPTIONS_LIMIT = 100;

const FIELDS = ['institutionId', 'name', 'centralEmail', 'centralPhone'] as const;
type Field = (typeof FIELDS)[number];

const MESSAGES: Record<Field, Record<string, string>> = {
  institutionId: { required: 'Escolha a IES.' },
  name: { required: 'Informe o nome.' },
  centralEmail: { required: 'Informe o e-mail central.', email: 'Informe um e-mail válido.' },
  centralPhone: { required: 'Informe o telefone central.' },
};

/** Cadastro e edição de CA (RF009, RF010). Sem `id` na rota é cadastro. */
@Component({
  selector: 'app-center-form',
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
    PhoneMask,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './center-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CenterForm implements OnInit {
  private readonly centers = inject(AcademicCenters);
  private readonly institutions = inject(Institutions);
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly id = this.route.snapshot.paramMap.get('id');
  protected readonly isEditing = this.id !== null;
  protected readonly backLink = this.id ? ['/academic/centers', this.id] : ['/academic/centers'];

  protected readonly isLoading = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly loadError = signal('');
  protected readonly generalError = signal('');
  private readonly apiError = signal<ApiError | null>(null);

  /** No cadastro: as IES ativas para escolher. */
  protected readonly institutionOptions = signal<InstitutionSummary[]>([]);
  /** Na edição: a IES do CA, só para leitura (D27). */
  protected readonly institutionAcronym = signal('');

  protected readonly form = this.formBuilder.nonNullable.group({
    institutionId: ['', [Validators.required]],
    name: ['', [Validators.required]],
    centralEmail: ['', [Validators.required, Validators.email]],
    centralPhone: ['', [Validators.required]],
  });

  ngOnInit(): void {
    if (this.id) {
      this.loadCenter(this.id);
    } else {
      this.loadInstitutions();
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
      name: value.name.trim(),
      centralEmail: value.centralEmail.trim(),
      centralPhone: value.centralPhone,
    };
    const request = this.id
      ? this.centers.update(this.id, data)
      : this.centers.create({ ...data, institutionId: value.institutionId });

    this.isSubmitting.set(true);

    request.pipe(finalize(() => this.isSubmitting.set(false))).subscribe({
      next: (center) => void this.router.navigate(['/academic/centers', center.id]),
      error: (error: HttpErrorResponse) => {
        this.apiError.set(readApiError(error));
        this.generalError.set(
          generalMessage(error, FIELDS, 'Não foi possível salvar o CA. Tente novamente.'),
        );
      },
    });
  }

  private loadCenter(id: string): void {
    this.centers
      .get(id)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (center) => {
          this.institutionAcronym.set(center.institutionAcronym);
          this.form.patchValue({
            institutionId: center.institutionId,
            name: center.name,
            centralEmail: center.centralEmail,
            centralPhone: center.centralPhone,
          });
        },
        error: (error: HttpErrorResponse) =>
          this.loadError.set(
            generalMessage(error, [], 'Não foi possível carregar o CA. Tente novamente.'),
          ),
      });
  }

  private loadInstitutions(): void {
    this.institutions
      .search({ status: 'ACTIVE' }, 0, INSTITUTION_OPTIONS_LIMIT)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (page) => this.institutionOptions.set(page.content),
        error: (error: HttpErrorResponse) =>
          this.loadError.set(
            generalMessage(error, [], 'Não foi possível carregar as IES. Tente novamente.'),
          ),
      });
  }
}
