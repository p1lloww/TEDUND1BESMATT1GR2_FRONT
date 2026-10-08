import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { API_BASE_URL } from '../http/api-url';
import { AuthService } from './auth.service';
import { fakeToken } from './testing';

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  function setup(): void {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  }

  function signIn(token = fakeToken(600), mustChangePassword = false): void {
    auth.login({ login: ' Ana@UCSAL.br ', password: 'segredo' }).subscribe();
    http.expectOne(`${API_BASE_URL}/auth/login`).flush({
      token,
      roles: ['USER', 'COLLABORATOR'],
      mustChangePassword,
    });
  }

  beforeEach(() => sessionStorage.clear());

  afterEach(() => {
    http.verify();
    sessionStorage.clear();
  });

  it('inicia a sessão com token, perfis e login normalizado', () => {
    setup();
    signIn();
    expect(auth.sessionStatus()).toBe('active');
    expect(auth.userLogin()).toBe('ana@ucsal.br');
    expect(auth.roles()).toEqual(['USER', 'COLLABORATOR']);
    expect(auth.hasAnyRole(['ADMIN'])).toBe(false);
    expect(auth.hasAnyRole(['ADMIN', 'COLLABORATOR'])).toBe(true);
    expect(auth.mustChangePassword()).toBe(false);
  });

  it('envia as credenciais em JSON', () => {
    setup();
    auth.login({ login: 'ana@ucsal.br', password: 'segredo' }).subscribe();
    const request = http.expectOne(`${API_BASE_URL}/auth/login`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ login: 'ana@ucsal.br', password: 'segredo' });
    request.flush({ token: fakeToken(600), roles: ['USER'], mustChangePassword: false });
  });

  it('guarda a indicação de troca obrigatória de senha', () => {
    setup();
    signIn(fakeToken(600), true);
    expect(auth.mustChangePassword()).toBe(true);
  });

  it('restaura a sessão guardada ao iniciar', () => {
    setup();
    signIn();
    TestBed.resetTestingModule();
    setup();
    expect(auth.sessionStatus()).toBe('active');
    expect(auth.userLogin()).toBe('ana@ucsal.br');
  });

  it('chama o back no logout e limpa o token', () => {
    setup();
    signIn();
    let finished = false;
    auth.logout().subscribe(() => (finished = true));
    const request = http.expectOne(`${API_BASE_URL}/auth/logout`);
    expect(request.request.method).toBe('POST');
    request.flush(null);
    expect(finished).toBe(true);
    expect(auth.token()).toBeNull();
    expect(sessionStorage.getItem('scea.session')).toBeNull();
    expect(auth.sessionStatus()).toBe('none');
  });

  it('limpa o token mesmo quando o logout falha no back', () => {
    setup();
    signIn();
    auth.logout().subscribe();
    http.expectOne(`${API_BASE_URL}/auth/logout`).flush(null, { status: 500, statusText: 'Erro' });
    expect(auth.token()).toBeNull();
  });

  it('não chama o back no logout sem sessão', () => {
    setup();
    auth.logout().subscribe();
    http.expectNone(`${API_BASE_URL}/auth/logout`);
  });

  it('encerra a sessão com token expirado', () => {
    setup();
    signIn(fakeToken(-5));
    expect(auth.sessionStatus()).toBe('expired');
    auth.endSession();
    expect(auth.token()).toBeNull();
    expect(auth.sessionStatus()).toBe('none');
  });

  it('leva ao login com aviso ao expirar a sessão', () => {
    setup();
    signIn();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    auth.expireSession();
    expect(auth.token()).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/identidade/login'], {
      queryParams: { sessaoExpirada: 'true' },
    });
  });
});
