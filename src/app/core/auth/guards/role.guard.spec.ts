import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';

import { AuthRole } from '../models/auth';
import { buildSession, storeSession } from '../testing/session';
import { roleGuard } from './role.guard';

describe('roleGuard', () => {
  function runGuard(url: string, roles?: AuthRole[]) {
    const route = new ActivatedRouteSnapshot();
    route.data = roles ? { roles } : {};

    return TestBed.runInInjectionContext(() => roleGuard(route, { url } as RouterStateSnapshot));
  }

  function configure(): void {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideRouter([])],
    });
  }

  function serialize(result: unknown): string {
    return TestBed.inject(Router).serializeUrl(result as UrlTree);
  }

  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('should allow a route that one of the accumulated roles can access', () => {
    storeSession(buildSession(['USER', 'COLLABORATOR']));
    configure();

    expect(runGuard('/spaces', ['COLLABORATOR'])).toBe(true);
  });

  it('should send to the access denied page when no role matches', () => {
    storeSession(buildSession(['USER']));
    configure();

    expect(serialize(runGuard('/academic', ['ADMIN']))).toBe('/access-denied');
  });

  it('should allow a route that declares no roles', () => {
    storeSession(buildSession(['USER']));
    configure();

    expect(runGuard('/anything')).toBe(true);
  });

  it('should redirect to the login without a session', () => {
    configure();

    expect(serialize(runGuard('/audit', ['ADMIN']))).toBe('/login?returnUrl=%2Faudit');
  });
});
