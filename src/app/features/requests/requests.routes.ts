import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';

import { roleGuard } from '../../core/auth/guards/role.guard';
import { Auth } from '../../core/auth/services/auth.service';
import { RequestsHome } from './pages/requests-home/requests-home.component';

/**
 * Entrada do módulo: quem tem o perfil Usuário vai para as reservas e quem só tem o de
 * Colaborador vai para a análise das reservas; as outras contas ficam na moldura, que avisa
 * que não há telas para elas.
 */
const startAtFirstScreen: CanActivateFn = () => {
  const auth = inject(Auth);
  const router = inject(Router);

  if (auth.hasAnyRole(['USER'])) {
    return router.createUrlTree(['/requests/reservas']);
  }

  return auth.hasAnyRole(['COLLABORATOR'])
    ? router.createUrlTree(['/requests/analise-reservas'])
    : true;
};

const loadReport = () =>
  import('./pages/request-report/request-report.component').then(
    (component) => component.RequestReportPage,
  );

export const REQUESTS_ROUTES: Routes = [
  {
    path: '',
    component: RequestsHome,
    children: [
      { path: '', pathMatch: 'full', canActivate: [startAtFirstScreen], children: [] },
      {
        path: 'reservas',
        canActivate: [roleGuard],
        data: { roles: ['USER'] },
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () =>
              import('./pages/reservation-list/reservation-list.component').then(
                (component) => component.ReservationList,
              ),
          },
          {
            path: 'nova',
            loadComponent: () =>
              import('./pages/reservation-form/reservation-form.component').then(
                (component) => component.ReservationForm,
              ),
          },
          {
            path: ':id/editar',
            loadComponent: () =>
              import('./pages/reservation-form/reservation-form.component').then(
                (component) => component.ReservationForm,
              ),
          },
        ],
      },
      {
        path: 'espacos',
        canActivate: [roleGuard],
        data: { roles: ['USER'] },
        loadComponent: () =>
          import('./pages/space-catalog/space-catalog.component').then(
            (component) => component.SpaceCatalogPage,
          ),
      },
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
      {
        path: 'analise-reservas',
        canActivate: [roleGuard],
        data: { roles: ['COLLABORATOR'] },
        loadComponent: () =>
          import('./pages/reservation-review/reservation-review.component').then(
            (component) => component.ReservationReview,
          ),
      },
      {
        path: 'analise-software',
        canActivate: [roleGuard],
        data: { roles: ['COLLABORATOR'] },
        loadComponent: () =>
          import('./pages/software-review/software-review.component').then(
            (component) => component.SoftwareReview,
          ),
      },
      {
        path: 'relatorios',
        children: [
          {
            path: 'usuario',
            canActivate: [roleGuard],
            data: { roles: ['USER'], audience: 'USER' },
            loadComponent: loadReport,
          },
          {
            path: 'colaborador',
            canActivate: [roleGuard],
            data: { roles: ['COLLABORATOR'], audience: 'COLLABORATOR' },
            loadComponent: loadReport,
          },
        ],
      },
    ],
  },
];
