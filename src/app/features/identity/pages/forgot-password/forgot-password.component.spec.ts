import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ForgotPassword } from './forgot-password.component';

describe('ForgotPassword', () => {
  let component: ForgotPassword;
  let fixture: ComponentFixture<ForgotPassword>;
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    sessionStorage.clear();

    await TestBed.configureTestingModule({
      imports: [ForgotPassword],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ForgotPassword);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpTesting.verify();
    sessionStorage.clear();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not submit an invalid email', () => {
    component.form.controls.email.setValue('email-invalido');

    component.submit();

    expect(component.emailErrors()).toContain('Informe um e-mail válido.');
    httpTesting.expectNone('/api/auth/password/forgot');
  });

  it('should request the link and always show the neutral message', () => {
    component.form.controls.email.setValue('  pessoa@ucsal.br  ');

    component.submit();

    const request = httpTesting.expectOne('/api/auth/password/forgot');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      email: 'pessoa@ucsal.br',
    });

    request.flush(null, {
      status: 204,
      statusText: 'No Content',
    });

    expect(component.successMessage()).toBe(
      'Se existir uma conta ativa para este e-mail, enviaremos um link para redefinir a senha.',
    );
  });

  it('should display a field error returned by the back-end', () => {
    component.form.controls.email.setValue('pessoa@ucsal.br');

    component.submit();

    httpTesting.expectOne('/api/auth/password/forgot').flush(
      {
        status: 400,
        error: 'Requisição inválida',
        message: 'Há campos inválidos na requisição.',
        path: '/auth/password/forgot',
        timestamp: '2026-10-11T20:00:00-03:00',
        fields: [
          {
            field: 'email',
            message: 'Informe um e-mail válido.',
          },
        ],
      },
      {
        status: 400,
        statusText: 'Bad Request',
      },
    );

    expect(component.emailErrors()).toContain('Informe um e-mail válido.');
    expect(component.generalError()).toBe('');
  });
});
