import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AuthRole } from '../../core/auth/models/auth';
import { provideSceaMaterial } from '../../core/material/material.providers';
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
        provideSceaMaterial(),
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
    expect(await open(['USER'], '/requests')).toBe('/requests/reservations');
  });

  it('should take an account with only the collaborator profile to the reservation review', async () => {
    expect(await open(['COLLABORATOR'], '/requests')).toBe('/requests/reservation-review');
  });

  it('should take an account with both profiles to its own reservations', async () => {
    expect(await open(['USER', 'COLLABORATOR'], '/requests')).toBe('/requests/reservations');
  });

  it('should open the software review to the collaborator profile', async () => {
    expect(await open(['COLLABORATOR'], '/requests/software-review')).toBe(
      '/requests/software-review',
    );
  });

  it('should refuse the review screens to an account without the collaborator profile', async () => {
    expect(await open(['USER'], '/requests/reservation-review')).toBe('/access-denied');
  });

  it('should refuse the software review to an account without the collaborator profile', async () => {
    expect(await open(['USER'], '/requests/software-review')).toBe('/access-denied');
  });

  it('should keep an account without a profile of the module at its entry', async () => {
    expect(await open(['ADMIN'], '/requests')).toBe('/requests');
  });

  it('should open each report only to its own profile', async () => {
    expect(await open(['USER'], '/requests/reports/user')).toBe('/requests/reports/user');
  });

  it('should refuse the report of the collaborator to an account without that profile', async () => {
    expect(await open(['USER'], '/requests/reports/collaborator')).toBe('/access-denied');
  });

  it('should refuse the report of the user to an account without that profile', async () => {
    expect(await open(['COLLABORATOR'], '/requests/reports/user')).toBe('/access-denied');
  });

  it('should refuse the software screens to an account without the user profile', async () => {
    expect(await open(['COLLABORATOR'], '/requests/software/new')).toBe('/access-denied');
  });

  it('should refuse the reservation screens to an account without the user profile', async () => {
    expect(await open(['COLLABORATOR'], '/requests/reservations/new')).toBe('/access-denied');
  });

  it('should open the consultation of spaces to the user profile (RF038)', async () => {
    expect(await open(['USER'], '/requests/spaces')).toBe('/requests/spaces');
  });

  it('should refuse the consultation of spaces to an account without the user profile', async () => {
    expect(await open(['COLLABORATOR'], '/requests/spaces')).toBe('/access-denied');
  });
});
