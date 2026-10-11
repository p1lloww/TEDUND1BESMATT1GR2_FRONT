import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { Auth } from '../services/auth.service';
import { loginRedirect } from './login-redirect';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);

  // Havia sessão e ela deixou de valer: o token venceu com a tela aberta.
  const hadSession = auth.session() !== null;

  if (auth.isAuthenticated()) {
    return true;
  }

  return loginRedirect(router, state.url, hadSession);
};
