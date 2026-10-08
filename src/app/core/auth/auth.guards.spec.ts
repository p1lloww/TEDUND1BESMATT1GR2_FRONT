import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { EnvironmentInjector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Route,
  Router,
  RouterStateSnapshot,
  UrlSegment,
  UrlTree,
  provideRouter,
} from '@angular/router';

import { API_BASE_URL } from '../http/api-url';
import { authGuard, guestGuard, passwordChangeGuard, roleGuard } from './auth.guards';
import { AuthService } from './auth.service';
import { Role } from './auth.models';
import { fakeToken } from './testing';

describe('guards', () => {
  let auth: AuthService;
  let http: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => sessionStorage.clear());

  function signIn(roles: Role[], mustChangePassword = false, token = fakeToken(600)): void {
    auth.login({ login: 'ana@ucsal.br', password: 'x' }).subscribe();
    http.expectOne(`${API_BASE_URL}/auth/login`).flush({ token, roles, mustChangePassword });
  }

  function run<T>(fn: () => T): T {
    return runInInjectionContext(TestBed.inject(EnvironmentInjector), fn);
  }

  const state = (url: string) => ({ url }) as RouterStateSnapshot;
  const route = {} as ActivatedRouteSnapshot;

  function asUrl(result: unknown): string {
    return router.serializeUrl(result as UrlTree);
  }

  it('authGuard leva ao login guardando a rota pedida', () => {
    const result = run(() => authGuard(route, state('/espacos')));
    expect(asUrl(result)).toBe('/identidade/login?returnUrl=%2Fespacos');
  });

  it('authGuard avisa sobre sessão expirada', () => {
    signIn(['USER'], false, fakeToken(-5));
    const result = run(() => authGuard(route, state('/espacos')));
    expect(asUrl(result)).toBe('/identidade/login?sessaoExpirada=true');
    expect(auth.token()).toBeNull();
  });

  it('roleGuard não descarta a sessão expirada antes do authGuard', () => {
    signIn(['USER'], false, fakeToken(-5));
    expect(run(() => roleGuard({ data: { roles: ['ADMIN'] } } as unknown as Route, []))).toBe(true);
    expect(asUrl(run(() => authGuard(route, state('/auditoria'))))).toBe(
      '/identidade/login?sessaoExpirada=true',
    );
  });

  it('authGuard libera quem está autenticado', () => {
    signIn(['USER']);
    expect(run(() => authGuard(route, state('/inicio')))).toBe(true);
  });

  it('authGuard exige a troca de senha temporária', () => {
    signIn(['USER'], true);
    expect(asUrl(run(() => authGuard(route, state('/inicio'))))).toBe('/identidade/trocar-senha');
  });

  it('passwordChangeGuard exige autenticação', () => {
    expect(asUrl(run(() => passwordChangeGuard(route, state('/identidade/trocar-senha'))))).toBe(
      '/identidade/login',
    );
    signIn(['USER'], true);
    expect(run(() => passwordChangeGuard(route, state('/identidade/trocar-senha')))).toBe(true);
  });

  it('guestGuard libera o login e redireciona quem já entrou', () => {
    expect(run(() => guestGuard(route, state('/identidade/login')))).toBe(true);
    signIn(['USER']);
    expect(asUrl(run(() => guestGuard(route, state('/identidade/login'))))).toBe('/inicio');
  });

  it('guestGuard leva quem deve trocar a senha para a troca', () => {
    signIn(['USER'], true);
    expect(asUrl(run(() => guestGuard(route, state('/identidade/login'))))).toBe(
      '/identidade/trocar-senha',
    );
  });

  describe('roleGuard', () => {
    const adminOnly = { data: { roles: ['ADMIN'] } } as unknown as Route;
    const segments: UrlSegment[] = [];

    it('libera o perfil permitido', () => {
      signIn(['ADMIN']);
      expect(run(() => roleGuard(adminOnly, segments))).toBe(true);
    });

    it('bloqueia perfil sem permissão e volta ao início', () => {
      signIn(['USER']);
      expect(asUrl(run(() => roleGuard(adminOnly, segments)))).toBe('/inicio');
    });

    it('considera perfis acumulados', () => {
      signIn(['USER', 'ADMIN']);
      expect(run(() => roleGuard(adminOnly, segments))).toBe(true);
    });

    it('deixa o authGuard tratar quem não está autenticado', () => {
      expect(run(() => roleGuard(adminOnly, segments))).toBe(true);
    });
  });
});
