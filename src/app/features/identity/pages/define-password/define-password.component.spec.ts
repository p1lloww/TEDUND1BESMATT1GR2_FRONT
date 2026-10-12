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
});
