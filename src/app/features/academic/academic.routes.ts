import { Routes } from '@angular/router';

import { AcademicHome } from './pages/academic-home/academic-home.component';

export const ACADEMIC_ROUTES: Routes = [
  {
    path: '',
    component: AcademicHome,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'instituicoes' },
      {
        path: 'instituicoes',
        loadComponent: () =>
          import('./pages/institution-list/institution-list.component').then(
            (component) => component.InstitutionList,
          ),
      },
      {
        path: 'instituicoes/nova',
        loadComponent: () =>
          import('./pages/institution-form/institution-form.component').then(
            (component) => component.InstitutionForm,
          ),
      },
      {
        path: 'instituicoes/:id',
        loadComponent: () =>
          import('./pages/institution-details/institution-details.component').then(
            (component) => component.InstitutionDetailsPage,
          ),
      },
      {
        path: 'instituicoes/:id/editar',
        loadComponent: () =>
          import('./pages/institution-form/institution-form.component').then(
            (component) => component.InstitutionForm,
          ),
      },
      {
        path: 'centros',
        loadComponent: () =>
          import('./pages/center-list/center-list.component').then(
            (component) => component.CenterList,
          ),
      },
      {
        path: 'centros/novo',
        loadComponent: () =>
          import('./pages/center-form/center-form.component').then(
            (component) => component.CenterForm,
          ),
      },
      {
        path: 'centros/:id',
        loadComponent: () =>
          import('./pages/center-details/center-details.component').then(
            (component) => component.CenterDetailsPage,
          ),
      },
      {
        path: 'centros/:id/editar',
        loadComponent: () =>
          import('./pages/center-form/center-form.component').then(
            (component) => component.CenterForm,
          ),
      },
    ],
  },
];
