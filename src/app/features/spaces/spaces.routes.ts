import { Routes } from '@angular/router';

export const SPACES_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./pages/space-list/space-list.component').then((component) => component.SpaceList),
  },
  {
    path: 'novo',
    loadComponent: () =>
      import('./pages/space-form/space-form.component').then((component) => component.SpaceForm),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./pages/space-details/space-details.component').then(
        (component) => component.SpaceDetailsPage,
      ),
  },
  {
    path: ':id/editar',
    loadComponent: () =>
      import('./pages/space-form/space-form.component').then((component) => component.SpaceForm),
  },
];
