import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { Auth } from '../../../../core/auth/services/auth.service';
import { FormField } from '../../../../shared/components/form-field/form-field.component';
import { ApiError, getFieldErrors } from '../../../../shared/models/api-error';

@Component({
  selector: 'app-forgot-password',
  imports: [FormField, ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.scss',
})
export class ForgotPassword {
  private readonly auth = inject(Auth);
  private readonly formBuilder = inject(FormBuilder);

  readonly isSubmitting = signal(false);
  readonly successMessage = signal('');
  readonly generalError = signal('');
  readonly apiError = signal<ApiError | null>(null);

  readonly form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  submit(): void {
    this.successMessage.set('');
    this.generalError.set('');
    this.apiError.set(null);

    const email = this.form.controls.email.value.trim();
    this.form.controls.email.setValue(email);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);

    this.auth
      .forgotPassword({
        email,
      })

      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => {
          this.successMessage.set(
            'Se existir uma conta ativa para este e-mail, enviaremos um link para redefinir a senha.',
          );
        },
        error: (error: HttpErrorResponse) => {
          const apiError = this.readApiError(error);
          this.apiError.set(apiError);

          if (getFieldErrors(apiError, 'email').length > 0) {
            return;
          }

          this.generalError.set(
            apiError?.message ?? 'Não foi possível solicitar o link. Tente novamente.',
          );
        },
      });
  }

  emailErrors(): string[] {
    const control = this.form.controls.email;
    const errors = getFieldErrors(this.apiError(), 'email');

    if (!control.touched) {
      return errors;
    }

    if (control.hasError('required')) {
      return ['Informe o e-mail.', ...errors];
    }

    if (control.hasError('email')) {
      return ['Informe um e-mail válido.', ...errors];
    }

    return errors;
  }

  private readApiError(error: HttpErrorResponse): ApiError | null {
    const response = error.error as Partial<ApiError> | undefined;

    if (typeof response?.message !== 'string') {
      return null;
    }

    return response as ApiError;
  }
}
