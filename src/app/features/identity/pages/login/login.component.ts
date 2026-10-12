import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { Auth } from '../../../../core/auth/services/auth.service';
import { Alert } from '../../../../shared/components/alert/alert.component';
import { Brand } from '../../../../shared/components/brand/brand.component';
import { FieldErrors } from '../../../../shared/directives/field-errors.directive';
import { ApiError } from '../../../../shared/models/api-error';

@Component({
  selector: 'app-login',
  imports: [
    Alert,
    Brand,
    FieldErrors,
    MatButton,
    MatError,
    MatFormField,
    MatInput,
    MatLabel,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './login.component.html',
})
export class Login implements OnInit {
  private readonly auth = inject(Auth);
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly isSubmitting = signal(false);
  readonly generalError = signal('');

  readonly sessionExpired = this.route.snapshot.queryParamMap.get('sessionExpired') === 'true';

  readonly passwordDefined = this.route.snapshot.queryParamMap.get('passwordDefined') === 'true';

  readonly form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.maxLength(72)]],
  });

  ngOnInit(): void {
    if (this.auth.isAuthenticated()) {
      void this.router.navigateByUrl(this.auth.homeRoute());
    }
  }

  submit(): void {
    this.generalError.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);

    this.auth
      .login(this.form.getRawValue())
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => {
          void this.router.navigateByUrl(this.safeReturnUrl());
        },
        error: (error: HttpErrorResponse) => {
          this.generalError.set(this.loginErrorMessage(error));
        },
      });
  }

  emailErrors(): string[] {
    const control = this.form.controls.email;

    if (!control.touched) {
      return [];
    }

    if (control.hasError('required')) {
      return ['Informe o e-mail.'];
    }

    if (control.hasError('email')) {
      return ['Informe um e-mail válido.'];
    }

    return [];
  }

  passwordErrors(): string[] {
    const control = this.form.controls.password;

    if (!control.touched) {
      return [];
    }

    if (control.hasError('required')) {
      return ['Informe a senha.'];
    }

    if (control.hasError('maxlength')) {
      return ['A senha deve possuir no máximo 72 caracteres.'];
    }

    return [];
  }

  private safeReturnUrl(): string {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');

    if (returnUrl?.startsWith('/') && !returnUrl.startsWith('//')) {
      return returnUrl;
    }

    return this.auth.homeRoute();
  }

  private loginErrorMessage(error: HttpErrorResponse): string {
    if (error.status === 401) {
      return 'E-mail ou senha inválidos.';
    }

    const apiError = error.error as Partial<ApiError> | undefined;

    if (typeof apiError?.message === 'string' && apiError.message.trim()) {
      return apiError.message;
    }

    return 'Não foi possível entrar no sistema. Tente novamente.';
  }
}
