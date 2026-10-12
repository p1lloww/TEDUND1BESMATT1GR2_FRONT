import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';

import { DefinePassword } from './define-password.component';

describe('DefinePassword', () => {
  let component: DefinePassword;
  let fixture: ComponentFixture<DefinePassword>;
  let httpTesting: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    sessionStorage.clear();

    await TestBed.configureTestingModule({
      imports: [DefinePassword],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap({
                token: 'token-do-link',
              }),
            },
          },
        },
      ],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(DefinePassword);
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

  it('should reject different passwords without calling the API', () => {
    component.form.setValue({
      newPassword: 'SenhaSegura123',
      confirmPassword: 'SenhaDiferente123',
    });

    component.submit();

    expect(component.confirmPasswordErrors()).toContain('As senhas não coincidem.');
    httpTesting.expectNone('/api/auth/password');
  });

  it('should define the password and redirect to the login', () => {
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.form.setValue({
      newPassword: 'SenhaSegura123',
      confirmPassword: 'SenhaSegura123',
    });

    component.submit();

    const request = httpTesting.expectOne('/api/auth/password');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      token: 'token-do-link',
      newPassword: 'SenhaSegura123',
    });

    request.flush(null, {
      status: 204,
      statusText: 'No Content',
    });

    expect(navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: {
        passwordDefined: true,
      },
    });
  });

  it('should display a password error returned by the back-end', () => {
    component.form.setValue({
      newPassword: 'SenhaSegura123',
      confirmPassword: 'SenhaSegura123',
    });

    component.submit();

    httpTesting.expectOne('/api/auth/password').flush(
      {
        status: 422,
        error: 'Regra de negócio',
        message: 'Não foi possível definir a senha.',
        path: '/auth/password',
        timestamp: '2026-10-11T20:00:00-03:00',
        fields: [
          {
            field: 'newPassword',
            message: 'A senha informada não atende aos critérios de segurança.',
          },
        ],
      },
      {
        status: 422,
        statusText: 'Unprocessable Content',
      },
    );

    expect(component.passwordErrors()).toContain(
      'A senha informada não atende aos critérios de segurança.',
    );
  });

  it('should keep a password error out of the general message', () => {
    component.form.setValue({
      newPassword: 'SenhaSegura123',
      confirmPassword: 'SenhaSegura123',
    });

    component.submit();

    httpTesting.expectOne('/api/auth/password').flush(
      {
        status: 422,
        error: 'Regra de negócio',
        message: 'A senha é longa demais. Use no máximo 72 caracteres sem acento.',
        path: '/auth/password',
        timestamp: '2026-10-11T20:00:00-03:00',
        fields: [
          {
            field: 'newPassword',
            message: 'A senha é longa demais. Use no máximo 72 caracteres sem acento.',
          },
        ],
      },
      {
        status: 422,
        statusText: 'Unprocessable Content',
      },
    );
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;

    expect(component.generalError()).toBe('');
    expect(page.querySelector('.define-password-message--error')).toBeNull();
  });

  it('should offer a new link when the back-end rejects the token', () => {
    component.form.setValue({
      newPassword: 'SenhaSegura123',
      confirmPassword: 'SenhaSegura123',
    });

    component.submit();

    httpTesting.expectOne('/api/auth/password').flush(
      {
        status: 422,
        error: 'Regra de negócio',
        message: 'Link inválido ou expirado. Peça um novo link.',
        path: '/auth/password',
        timestamp: '2026-10-11T20:00:00-03:00',
        fields: [
          {
            field: 'token',
            message: 'Link inválido ou expirado. Peça um novo link.',
          },
        ],
      },
      {
        status: 422,
        statusText: 'Unprocessable Content',
      },
    );
    fixture.detectChanges();

    const message = (fixture.nativeElement as HTMLElement).querySelector(
      '.define-password-message--error',
    );

    expect(message?.textContent).toContain('Link inválido ou expirado. Peça um novo link.');
    expect(message?.querySelector('a')?.getAttribute('href')).toBe('/esqueci-senha');
    expect(component.passwordErrors()).toEqual([]);
  });

  it('should not blame the link when the server is unreachable', () => {
    component.form.setValue({
      newPassword: 'SenhaSegura123',
      confirmPassword: 'SenhaSegura123',
    });

    component.submit();

    httpTesting.expectOne('/api/auth/password').error(new ProgressEvent('error'));
    fixture.detectChanges();

    const message = (fixture.nativeElement as HTMLElement).querySelector(
      '.define-password-message--error',
    );

    expect(message?.textContent).toContain(
      'Não foi possível conectar ao servidor. Tente novamente.',
    );
    expect(message?.querySelector('a')).toBeNull();
  });

  it('should not cut a pasted password longer than the limit', () => {
    const inputs = (fixture.nativeElement as HTMLElement).querySelectorAll('input');

    expect(inputs.length).toBe(2);
    inputs.forEach((input) => expect(input.hasAttribute('maxlength')).toBe(false));

    component.form.controls.newPassword.setValue('a'.repeat(73));
    component.form.controls.newPassword.markAsTouched();

    expect(component.passwordErrors()).toContain('A senha deve possuir no máximo 72 caracteres.');
  });
});

describe('DefinePassword without a token', () => {
  let fixture: ComponentFixture<DefinePassword>;
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DefinePassword],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap({}),
            },
          },
        },
      ],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(DefinePassword);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should show the invalid link warning instead of the form', () => {
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('form')).toBeNull();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain(
      'O link está inválido ou incompleto. Solicite um novo link.',
    );
    expect(page.querySelector('.define-password-secondary-link')?.getAttribute('href')).toBe(
      '/esqueci-senha',
    );
  });
});
