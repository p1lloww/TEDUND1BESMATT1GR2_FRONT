import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { Auth } from '../../../../core/auth/services/auth.service';
import { Alert } from '../../../../shared/components/alert/alert.component';
import { Brand } from '../../../../shared/components/brand/brand.component';
import { FieldErrors } from '../../../../shared/directives/field-errors.directive';
import { ApiError, getFieldErrors } from '../../../../shared/models/api-error';

@Component({
  selector: 'app-define-password',
  imports: [
    Alert,
    Brand,
    FieldErrors,
    MatButton,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './define-password.component.html',
})
export class DefinePassword {
  private readonly auth = inject(Auth);
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly isSubmitting = signal(false);
  readonly generalError = signal('');
  readonly canRequestNewLink = signal(true);
  readonly apiError = signal<ApiError | null>(null);

  readonly token = this.route.snapshot.queryParamMap.get('token')?.trim() ?? '';

  readonly form = this.formBuilder.nonNullable.group({
    newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirmPassword: ['', [Validators.required]],
  });

  submit(): void {
    this.generalError.set('');
    this.canRequestNewLink.set(true);
    this.apiError.set(null);

    if (!this.token) {
      this.generalError.set('O link está inválido ou incompleto. Solicite um novo link.');
      return;
    }

    if (this.form.invalid || this.passwordsMismatch()) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);

    this.auth
      .definePassword({
        token: this.token,
        newPassword: this.form.controls.newPassword.value,
      })
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => {
          void this.router.navigate(['/login'], {
            queryParams: {
              passwordDefined: true,
            },
          });
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 0) {
            this.canRequestNewLink.set(false);
            this.generalError.set('Não foi possível conectar ao servidor. Tente novamente.');
            return;
          }

          const apiError = this.readApiError(error);
          this.apiError.set(apiError);

          if (getFieldErrors(apiError, 'newPassword').length > 0) {
            return;
          }

          this.generalError.set(
            apiError?.message ||
              'Não foi possível definir a senha. O link pode estar inválido, expirado ou já ter sido utilizado.',
          );
        },
      });
  }

  passwordErrors(): string[] {
    const control = this.form.controls.newPassword;
    const backendErrors = getFieldErrors(this.apiError(), 'newPassword');

    if (!control.touched) {
      return backendErrors;
    }

    if (control.hasError('required')) {
      return ['Informe a nova senha.', ...backendErrors];
    }

    if (control.hasError('minlength')) {
      return ['A senha deve possuir pelo menos 8 caracteres.', ...backendErrors];
    }

    if (control.hasError('maxlength')) {
      return ['A senha deve possuir no máximo 72 caracteres.', ...backendErrors];
    }

    return backendErrors;
  }

  confirmPasswordErrors(): string[] {
    const control = this.form.controls.confirmPassword;

    if (!control.touched) {
      return [];
    }

    if (control.hasError('required')) {
      return ['Confirme a nova senha.'];
    }

    if (this.passwordsMismatch()) {
      return ['As senhas não coincidem.'];
    }

    return [];
  }

  private passwordsMismatch(): boolean {
    const newPassword = this.form.controls.newPassword.value;
    const confirmation = this.form.controls.confirmPassword.value;

    return confirmation !== '' && newPassword !== confirmation;
  }

  private readApiError(error: HttpErrorResponse): ApiError | null {
    if (error.error && typeof error.error === 'object') {
      return error.error as ApiError;
    }

    return null;
  }
}
