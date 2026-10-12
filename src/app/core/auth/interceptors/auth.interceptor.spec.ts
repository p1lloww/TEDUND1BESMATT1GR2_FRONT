import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { buildSession, storeSession } from '../testing/session';
import { Auth } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

@Component({ template: '' })
class Blank {}

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let router: Router;

  function configure(): void {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'login', component: Blank },
          { path: 'spaces', component: Blank },
        ]),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  }

  const unauthorized = { status: 401, statusText: 'Unauthorized' };

  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    httpTesting.verify();
    sessionStorage.clear();
  });

  it('should send the token as a Bearer header', () => {
    storeSession(buildSession(['COLLABORATOR']));
    configure();

    http.get('/api/spaces').subscribe();

    const request = httpTesting.expectOne('/api/spaces');
    expect(request.request.headers.get('Authorization')).toBe('Bearer jwt-token');
    request.flush([]);
  });

  it('should not send the header without a session', () => {
    configure();

    http.get('/api/spaces').subscribe({ error: () => undefined });

    const request = httpTesting.expectOne('/api/spaces');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush([]);
  });

  it('should not send the token in the login request', () => {
    storeSession(buildSession(['USER']));
    configure();

    http.post('/api/auth/login', {}).subscribe();

    const request = httpTesting.expectOne('/api/auth/login');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });

  it('should end the session and go to the login with the warning on a 401', async () => {
    storeSession(buildSession(['COLLABORATOR']));
    configure();
    await router.navigateByUrl('/spaces');
    let status = 0;

    http.get('/api/spaces').subscribe({
      error: (error: { status: number }) => (status = error.status),
    });
    httpTesting.expectOne('/api/spaces').flush({}, unauthorized);
    await new Promise((resolve) => setTimeout(resolve));

    expect(status).toBe(401);
    expect(TestBed.inject(Auth).session()).toBeNull();
    expect(router.url).toBe('/login?sessionExpired=true&returnUrl=%2Fspaces');
  });

  it('should keep the session on other errors', () => {
    storeSession(buildSession(['COLLABORATOR']));
    configure();

    http.get('/api/spaces').subscribe({ error: () => undefined });
    httpTesting.expectOne('/api/spaces').flush({}, { status: 403, statusText: 'Forbidden' });

    expect(TestBed.inject(Auth).session()).not.toBeNull();
  });

  it('should not treat a refused login as an expired session', async () => {
    configure();
    await router.navigateByUrl('/login');

    http.post('/api/auth/login', {}).subscribe({ error: () => undefined });
    httpTesting.expectOne('/api/auth/login').flush({}, unauthorized);
    await new Promise((resolve) => setTimeout(resolve));

    expect(router.url).toBe('/login');
  });

  it.each(['/api/auth/password/forgot', '/api/auth/password'])(
    'should not send the token to the public endpoint %s',
    (endpoint) => {
      storeSession(buildSession(['USER']));
      configure();

      http.post(endpoint, {}).subscribe();

      const request = httpTesting.expectOne(endpoint);

      expect(request.request.headers.has('Authorization')).toBe(false);

      request.flush({});
    },
  );

  it('should not end the session when a public password request returns 401', async () => {
    storeSession(buildSession(['USER']));
    configure();
    await router.navigateByUrl('/spaces');

    http.post('/api/auth/password', {}).subscribe({
      error: () => undefined,
    });

    httpTesting.expectOne('/api/auth/password').flush({}, unauthorized);

    await new Promise((resolve) => setTimeout(resolve));

    expect(TestBed.inject(Auth).session()).not.toBeNull();
    expect(router.url).toBe('/spaces');
  });
});
