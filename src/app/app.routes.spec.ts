import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AuthRole } from './core/auth/models/auth';
import { buildSession, SESSION_STORAGE_KEY, storeSession } from './core/auth/testing/session';
import { provideSceaMaterial } from './core/material/material.providers';
import { routes } from './app.routes';

describe('routes', () => {
  afterEach(() => {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  });

  async function open(url: string, roles?: AuthRole[]): Promise<string> {
    if (roles) {
      storeSession(buildSession(roles));
    }

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideSceaMaterial(),
        provideRouter(routes),
      ],
    });

    await RouterTestingHarness.create(url);

    return TestBed.inject(Router).url;
  }

  it('should keep the token of an invite sent with the old Portuguese address (D43)', async () => {
    expect(await open('/definir-senha?token=abc-123')).toBe('/set-password?token=abc-123');
  });

  it('should send the old "forgot my password" address to the English one (D43)', async () => {
    expect(await open('/esqueci-senha')).toBe('/forgot-password');
  });

  it('should send the old identity module to the professors, where the profiles are managed', async () => {
    expect(await open('/identity', ['ADMIN'])).toBe('/academic/professors');
  });
});
