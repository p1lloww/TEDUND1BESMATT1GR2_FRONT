import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AuthRole } from '../../core/auth/models/auth';
import { buildSession, SESSION_STORAGE_KEY, storeSession } from '../../core/auth/testing/session';
import { REQUESTS_ROUTES } from './requests.routes';

describe('REQUESTS_ROUTES', () => {
  afterEach(() => {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  });

  async function open(roles: AuthRole[], url: string): Promise<string> {
    storeSession(buildSession(roles));

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'requests', children: REQUESTS_ROUTES },
          { path: 'access-denied', children: [] },
        ]),
      ],
    });

    await RouterTestingHarness.create(url);

    return TestBed.inject(Router).url;
  }

  it('should take the user profile straight to the reservations', async () => {
    expect(await open(['USER'], '/requests')).toBe('/requests/reservas');
  });

  it('should keep an account without the user profile at the entry of the module', async () => {
    expect(await open(['COLLABORATOR'], '/requests')).toBe('/requests');
  });

  it('should refuse the software screens to an account without the user profile', async () => {
    expect(await open(['COLLABORATOR'], '/requests/software/nova')).toBe('/access-denied');
  });

  it('should refuse the reservation screens to an account without the user profile', async () => {
    expect(await open(['COLLABORATOR'], '/requests/reservas/nova')).toBe('/access-denied');
  });

  it('should open the consultation of spaces to the user profile (RF038)', async () => {
    expect(await open(['USER'], '/requests/espacos')).toBe('/requests/espacos');
  });

  it('should refuse the consultation of spaces to an account without the user profile', async () => {
    expect(await open(['COLLABORATOR'], '/requests/espacos')).toBe('/access-denied');
  });
});
