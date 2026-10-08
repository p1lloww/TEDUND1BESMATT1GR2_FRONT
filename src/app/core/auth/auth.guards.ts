import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router } from '@angular/router';

import { CHANGE_PASSWORD_URL, HOME_URL, LOGIN_URL } from './auth-urls';
import { Role } from './auth.models';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const status = auth.sessionStatus();
  if (status === 'expired') {
    auth.endSession();
    return router.createUrlTree([LOGIN_URL], { queryParams: { sessaoExpirada: 'true' } });
  }
  if (status === 'none') {
    const queryParams = state.url && state.url !== '/' ? { returnUrl: state.url } : {};
    return router.createUrlTree([LOGIN_URL], { queryParams });
  }
  if (auth.mustChangePassword()) {
    return router.createUrlTree([CHANGE_PASSWORD_URL]);
  }
  return true;
};

export const passwordChangeGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const status = auth.sessionStatus();
  if (status === 'expired') {
    auth.endSession();
    return router.createUrlTree([LOGIN_URL], { queryParams: { sessaoExpirada: 'true' } });
  }
  return status === 'active' ? true : router.createUrlTree([LOGIN_URL]);
};

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const status = auth.sessionStatus();
  if (status === 'expired') {
    auth.endSession();
  }
  if (status !== 'active') {
    return true;
  }
  return router.createUrlTree([auth.mustChangePassword() ? CHANGE_PASSWORD_URL : HOME_URL]);
};

export const roleGuard: CanMatchFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.sessionStatus() !== 'active') {
    return true;
  }
  const allowed = (route.data?.['roles'] ?? []) as readonly Role[];
  return auth.hasAnyRole(allowed) ? true : router.createUrlTree([HOME_URL]);
};
