import { Routes } from '@angular/router';

import { authGuard, roleGuard } from './core/auth/auth.guards';
import { Shell } from './core/layout/shell/shell';
import { FEATURE_ROLES } from './core/navigation/navigation';

export const routes: Routes = [
  {
    path: 'identidade',
    loadChildren: () =>
      import('./features/identidade/identidade.routes').then((m) => m.IDENTIDADE_ROUTES),
  },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      {
        path: 'inicio',
        title: 'Início',
        loadComponent: () => import('./home/home').then((m) => m.Home),
      },
      {
        path: 'estrutura',
        canMatch: [roleGuard],
        data: { roles: FEATURE_ROLES.estrutura },
        loadChildren: () =>
          import('./features/estrutura/estrutura.routes').then((m) => m.ESTRUTURA_ROUTES),
      },
      {
        path: 'espacos',
        canMatch: [roleGuard],
        data: { roles: FEATURE_ROLES.espacos },
        loadChildren: () =>
          import('./features/espacos/espacos.routes').then((m) => m.ESPACOS_ROUTES),
      },
      {
        path: 'solicitacoes',
        canMatch: [roleGuard],
        data: { roles: FEATURE_ROLES.solicitacoes },
        loadChildren: () =>
          import('./features/solicitacoes/solicitacoes.routes').then((m) => m.SOLICITACOES_ROUTES),
      },
      {
        path: 'auditoria',
        canMatch: [roleGuard],
        data: { roles: FEATURE_ROLES.auditoria },
        loadChildren: () =>
          import('./features/auditoria/auditoria.routes').then((m) => m.AUDITORIA_ROUTES),
      },
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
    ],
  },
  { path: '**', redirectTo: '' },
];
