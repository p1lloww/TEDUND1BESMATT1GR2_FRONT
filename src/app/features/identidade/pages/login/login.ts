import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';

import { CHANGE_PASSWORD_URL, HOME_URL } from '../../../../core/auth/auth-urls';
import { AuthService } from '../../../../core/auth/auth.service';
import { toApiError } from '../../../../core/http/api-error';
import { applyApiErrors } from '../../../../shared/forms/apply-api-errors';
import { Alert } from '../../../../shared/ui/alert/alert';
import { FormField } from '../../../../shared/ui/form-field/form-field';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, FormField, Alert],
  templateUrl: './login.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(NonNullableFormBuilder);

  readonly sessaoExpirada = input<string>();
  readonly returnUrl = input<string>();

  protected readonly form = this.formBuilder.group({
    login: ['', Validators.required],
    password: ['', Validators.required],
  });

  protected readonly submitting = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected submit(): void {
    if (this.submitting()) {
      return;
    }
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.auth
      .login(this.form.getRawValue())
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (session) => {
          const target = session.mustChangePassword ? CHANGE_PASSWORD_URL : this.targetUrl();
          void this.router.navigateByUrl(target);
        },
        error: (error: unknown) => {
          const apiError = toApiError(error, { 401: 'Login ou senha inválidos.' });
          this.formError.set(applyApiErrors(this.form, apiError));
        },
      });
  }

  private targetUrl(): string {
    const url = this.returnUrl();
    const safe =
      !!url && url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/identidade');
    return safe ? url : HOME_URL;
  }
}
