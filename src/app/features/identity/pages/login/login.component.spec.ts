import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { Login } from './login.component';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {
    sessionStorage.clear();

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideHttpClient(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should start with an invalid empty form', () => {
    expect(component.form.invalid).toBe(true);
  });

  it('should validate an invalid email', () => {
    component.form.controls.email.setValue('email-invalido');
    component.form.controls.email.markAsTouched();

    expect(component.emailErrors()).toContain('Informe um e-mail válido.');
  });
});

describe('Login after the password definition', () => {
  let fixture: ComponentFixture<Login>;

  async function createWith(queryParams: Record<string, string>): Promise<void> {
    sessionStorage.clear();

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap(queryParams),
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
  }

  it('should show the success message when coming from the password definition', async () => {
    await createWith({ passwordDefined: 'true' });

    const message = (fixture.nativeElement as HTMLElement).querySelector('.login-message--success');

    expect(message?.textContent).toContain('Senha definida com sucesso. Entre com sua nova senha.');
  });

  it('should not show the success message on a regular access', async () => {
    await createWith({});

    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.login-message--success'),
    ).toBeNull();
  });
});
