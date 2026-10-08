import { Routes } from '@angular/router';

import { guestGuard, passwordChangeGuard } from '../../core/auth/auth.guards';

export const IDENTIDADE_ROUTES: Routes = [
  {
    path: 'login',
    title: 'Entrar',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    path: 'trocar-senha',
    title: 'Trocar senha',
    canActivate: [passwordChangeGuard],
    loadComponent: () => import('./pages/trocar-senha/trocar-senha').then((m) => m.TrocarSenha),
  },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
];
