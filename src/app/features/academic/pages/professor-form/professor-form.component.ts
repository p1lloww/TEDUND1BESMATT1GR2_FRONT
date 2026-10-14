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
import { AcademicCenter, CreatedProfessor } from '../../models/academic';
import { AcademicCenters } from '../../services/academic-centers.service';
import { Professors } from '../../services/professors.service';

/** Quantos CAs o campo oferece; é o tamanho máximo de página do back-end. */
const CENTER_OPTIONS_LIMIT = 100;

const FIELDS = ['centerId', 'registrationNumber', 'fullName', 'email', 'phone'] as const;
type Field = (typeof FIELDS)[number];

const MESSAGES: Record<Field, Record<string, string>> = {
  centerId: { required: 'Escolha o CA.' },
  registrationNumber: { required: 'Informe a matrícula.' },
  fullName: { required: 'Informe o nome completo.' },
  email: { required: 'Informe o e-mail de contato.', email: 'Informe um e-mail válido.' },
  phone: { required: 'Informe o telefone.' },
};

/**
 * Cadastro e edição de docente (RF015, RF016). Sem `id` na rota é cadastro.
 *
 * O cadastro cria também a conta de acesso, sem senha: o docente recebe o convite no e-mail de
 * contato e define a própria senha (D25). Nenhuma senha aparece nesta tela.
 */
@Component({
  selector: 'app-professor-form',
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
  templateUrl: './professor-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfessorForm implements OnInit {
  private readonly professors = inject(Professors);
  private readonly centers = inject(AcademicCenters);
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly id = this.route.snapshot.paramMap.get('id');
  protected readonly isEditing = this.id !== null;
  protected readonly backLink = this.id
    ? ['/academic/professors', this.id]
    : ['/academic/professors'];

  protected readonly isLoading = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly loadError = signal('');
  protected readonly generalError = signal('');
  private readonly apiError = signal<ApiError | null>(null);

  /** No cadastro: os CAs ativos para escolher. */
  protected readonly centerOptions = signal<AcademicCenter[]>([]);
  /** Na edição: o CA do docente, só para leitura (D30). */
  protected readonly centerName = signal('');
  /** Depois do cadastro: para onde foi o convite (D25). */
  protected readonly created = signal<CreatedProfessor | null>(null);

  protected readonly form = this.formBuilder.nonNullable.group({
    centerId: ['', [Validators.required]],
    registrationNumber: ['', [Validators.required]],
    fullName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required]],
  });

  ngOnInit(): void {
    if (this.id) {
      this.loadProfessor(this.id);
    } else {
      this.loadCenters();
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
      registrationNumber: value.registrationNumber.trim(),
      fullName: value.fullName.trim(),
      email: value.email.trim(),
      phone: value.phone,
    };

    this.isSubmitting.set(true);

    if (this.id) {
      this.professors
        .update(this.id, data)
        .pipe(finalize(() => this.isSubmitting.set(false)))
        .subscribe({
          next: (professor) => void this.router.navigate(['/academic/professors', professor.id]),
          error: (error: HttpErrorResponse) => this.showError(error),
        });
      return;
    }

    this.professors
      .create({ ...data, centerId: value.centerId })
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: (created) => this.created.set(created),
        error: (error: HttpErrorResponse) => this.showError(error),
      });
  }

  /** Limpa o formulário para cadastrar outro docente no mesmo CA. */
  protected registerAnother(): void {
    const centerId = this.form.controls.centerId.value;

    this.created.set(null);
    this.form.reset({ centerId });
  }

  private showError(error: HttpErrorResponse): void {
    this.apiError.set(readApiError(error));
    this.generalError.set(
      generalMessage(error, FIELDS, 'Não foi possível salvar o docente. Tente novamente.'),
    );
  }

  private loadProfessor(id: string): void {
    this.professors
      .get(id)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (professor) => {
          this.centerName.set(professor.centerName);
          this.form.patchValue({
            centerId: professor.centerId,
            registrationNumber: professor.registrationNumber,
            fullName: professor.fullName,
            email: professor.email,
            phone: professor.phone,
          });
        },
        error: (error: HttpErrorResponse) =>
          this.loadError.set(
            generalMessage(error, [], 'Não foi possível carregar o docente. Tente novamente.'),
          ),
      });
  }

  private loadCenters(): void {
    this.centers
      .search({ status: 'ACTIVE' }, 0, CENTER_OPTIONS_LIMIT)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (page) => this.centerOptions.set(page.content),
        error: (error: HttpErrorResponse) =>
          this.loadError.set(
            generalMessage(error, [], 'Não foi possível carregar os CAs. Tente novamente.'),
          ),
      });
  }
}
