import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../../environments/environment';
import { buildSession, SESSION_STORAGE_KEY, storeSession } from '../testing/session';
import { Auth } from './auth.service';

describe('Auth', () => {
  let httpTesting: HttpTestingController;

  // O serviço lê o sessionStorage ao ser criado, então cada teste prepara o storage antes.
  function createService(): Auth {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpTesting = TestBed.inject(HttpTestingController);

    return TestBed.inject(Auth);
  }

  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    httpTesting.verify();
    sessionStorage.clear();
  });

  it('should start without a session when nothing is stored', () => {
    const service = createService();

    expect(service.session()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.accessToken()).toBeNull();
  });

  it('should store the session returned by the login', () => {
    const service = createService();
    const response = buildSession(['ADMIN']);
    const credentials = { email: 'admin@ucsal.br', password: 'secret-password' };

    service.login(credentials).subscribe();

    const request = httpTesting.expectOne(`${environment.apiUrl}/auth/login`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(credentials);
    request.flush(response);

    expect(service.session()).toEqual(response);
    expect(service.accessToken()).toBe('jwt-token');
    expect(JSON.parse(sessionStorage.getItem(SESSION_STORAGE_KEY) ?? 'null')).toEqual(response);
  });

  it('should not create a session when the login is refused', () => {
    const service = createService();
    let status = 0;

    service.login({ email: 'admin@ucsal.br', password: 'wrong' }).subscribe({
      error: (error: { status: number }) => (status = error.status),
    });

    httpTesting
      .expectOne(`${environment.apiUrl}/auth/login`)
      .flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(status).toBe(401);
    expect(service.session()).toBeNull();
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('should restore a valid stored session', () => {
    storeSession(buildSession(['USER']));

    const service = createService();

    expect(service.isAuthenticated()).toBe(true);
    expect(service.roles()).toEqual(['USER']);
  });

  it('should discard a stored session that is already expired', () => {
    storeSession(buildSession(['USER'], -1_000));

    const service = createService();

    expect(service.session()).toBeNull();
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('should discard a stored session that is not valid JSON', () => {
    sessionStorage.setItem(SESSION_STORAGE_KEY, '{not-json');

    const service = createService();

    expect(service.session()).toBeNull();
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('should discard a stored session without roles', () => {
    sessionStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ token: 'jwt-token', expiresAt: buildSession([]).expiresAt }),
    );

    const service = createService();

    expect(service.session()).toBeNull();
  });

  it('should end the session when the token expires while the app is open', async () => {
    storeSession(buildSession(['USER'], 30));
    const service = createService();
    expect(service.isAuthenticated()).toBe(true);

    await new Promise((resolve) => setTimeout(resolve, 60));

    expect(service.accessToken()).toBeNull();
    expect(service.session()).toBeNull();
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('should call the back-end and clear the session on logout', () => {
    storeSession(buildSession(['USER']));
    const service = createService();

    service.logout().subscribe();

    const request = httpTesting.expectOne(`${environment.apiUrl}/auth/logout`);
    expect(request.request.method).toBe('POST');
    request.flush(null, { status: 204, statusText: 'No Content' });

    expect(service.session()).toBeNull();
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('should clear the session on logout even when the back-end fails', () => {
    storeSession(buildSession(['USER']));
    const service = createService();

    service.logout().subscribe({ error: () => undefined });

    httpTesting
      .expectOne(`${environment.apiUrl}/auth/logout`)
      .flush({}, { status: 500, statusText: 'Server Error' });

    expect(service.session()).toBeNull();
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('should accept any of the accumulated roles', () => {
    storeSession(buildSession(['COLLABORATOR', 'USER']));
    const service = createService();

    expect(service.hasAnyRole(['COLLABORATOR'])).toBe(true);
    expect(service.hasAnyRole(['USER', 'ADMIN'])).toBe(true);
    expect(service.hasAnyRole(['ADMIN'])).toBe(false);
    expect(service.hasAnyRole([])).toBe(false);
  });

  it('should not grant any role without a session', () => {
    const service = createService();

    expect(service.hasAnyRole(['ADMIN', 'COLLABORATOR', 'USER'])).toBe(false);
  });

  it('should pick the home route from the most privileged role', () => {
    storeSession(buildSession(['USER', 'ADMIN']));
    expect(createService().homeRoute()).toBe('/academic');
  });

  it('should send the collaborator to the spaces module', () => {
    storeSession(buildSession(['USER', 'COLLABORATOR']));
    expect(createService().homeRoute()).toBe('/spaces');
  });

  it('should send the plain user to the requests module', () => {
    storeSession(buildSession(['USER']));
    expect(createService().homeRoute()).toBe('/requests');
  });

  it('should request a password recovery link', () => {
    const service = createService();
    const body = {
      email: 'pessoa@ucsal.br',
    };

    service.forgotPassword(body).subscribe();

    const request = httpTesting.expectOne(`${environment.apiUrl}/auth/password/forgot`);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);

    request.flush(null, {
      status: 204,
      statusText: 'No Content',
    });
  });

  it('should define a password using the link token', () => {
    const service = createService();
    const body = {
      token: 'token-do-link',
      newPassword: 'SenhaSegura123',
    };

    service.definePassword(body).subscribe();

    const request = httpTesting.expectOne(`${environment.apiUrl}/auth/password`);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);

    request.flush(null, {
      status: 204,
      statusText: 'No Content',
    });
  });
});
