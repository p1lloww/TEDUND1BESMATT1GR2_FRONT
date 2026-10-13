import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';

import { roleGuard } from '../../core/auth/guards/role.guard';
import { Auth } from '../../core/auth/services/auth.service';
import { RequestsHome } from './pages/requests-home/requests-home.component';

/**
 * Entrada do módulo: quem tem o perfil Usuário vai para as solicitações de software; as outras
 * contas ficam na moldura, que avisa que ainda não há telas para elas.
 */
const startAtSoftware: CanActivateFn = () =>
  inject(Auth).hasAnyRole(['USER']) ? inject(Router).createUrlTree(['/requests/software']) : true;

export const REQUESTS_ROUTES: Routes = [
  {
    path: '',
    component: RequestsHome,
    children: [
      { path: '', pathMatch: 'full', canActivate: [startAtSoftware], children: [] },
      {
        path: 'software',
        canActivate: [roleGuard],
        data: { roles: ['USER'] },
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () =>
              import('./pages/software-request-list/software-request-list.component').then(
                (component) => component.SoftwareRequestList,
              ),
          },
          {
            path: 'nova',
            loadComponent: () =>
              import('./pages/software-request-form/software-request-form.component').then(
                (component) => component.SoftwareRequestForm,
              ),
          },
          {
            path: ':id',
            loadComponent: () =>
              import('./pages/software-request-details/software-request-details.component').then(
                (component) => component.SoftwareRequestDetailsPage,
              ),
          },
          {
            path: ':id/editar',
            loadComponent: () =>
              import('./pages/software-request-form/software-request-form.component').then(
                (component) => component.SoftwareRequestForm,
              ),
          },
        ],
      },
    ],
  },
];
