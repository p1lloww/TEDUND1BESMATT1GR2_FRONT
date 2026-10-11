import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthRole } from '../models/auth';
import { Auth } from '../services/auth.service';
import { loginRedirect } from './login-redirect';

export const roleGuard: CanActivateFn = (route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);

  const hadSession = auth.session() !== null;

  if (!auth.isAuthenticated()) {
    return loginRedirect(router, state.url, hadSession);
  }

  const allowedRoles = (route.data['roles'] ?? []) as readonly AuthRole[];

  if (allowedRoles.length === 0 || auth.hasAnyRole(allowedRoles)) {
    return true;
  }

  return router.createUrlTree(['/access-denied']);
};
