import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';

import { buildSession, storeSession } from '../testing/session';
import { Auth } from '../services/auth.service';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  function runGuard(url: string) {
    return TestBed.runInInjectionContext(() =>
      authGuard(new ActivatedRouteSnapshot(), { url } as RouterStateSnapshot),
    );
  }

  function configure(): void {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideRouter([])],
    });
  }

  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('should allow the navigation with a valid session', () => {
    storeSession(buildSession(['USER']));
    configure();

    expect(runGuard('/requests')).toBe(true);
  });

  it('should redirect to the login keeping the requested route', () => {
    configure();

    const result = runGuard('/academic') as UrlTree;

    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/login?returnUrl=%2Facademic');
  });

  it('should warn about the expired session when the token expires with the app open', async () => {
    storeSession(buildSession(['USER'], 30));
    configure();
    expect(TestBed.inject(Auth).isAuthenticated()).toBe(true);

    await new Promise((resolve) => setTimeout(resolve, 60));
    const result = runGuard('/requests') as UrlTree;

    expect(result.queryParams).toEqual({ returnUrl: '/requests', sessionExpired: 'true' });
    expect(TestBed.inject(Auth).session()).toBeNull();
  });
});
