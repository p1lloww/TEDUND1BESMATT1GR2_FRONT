import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'academic',
  },
  {
    path: 'academic',
    loadChildren: () =>
      import('./features/academic/academic.routes').then(
        (routes) => routes.ACADEMIC_ROUTES,
      ),
  },
  {
    path: 'identity',
    loadChildren: () =>
      import('./features/identity/identity.routes').then(
        (routes) => routes.IDENTITY_ROUTES,
      ),
  },
  {
    path: 'spaces',
    loadChildren: () =>
      import('./features/spaces/spaces.routes').then(
        (routes) => routes.SPACES_ROUTES,
      ),
  },
  {
    path: 'requests',
    loadChildren: () =>
      import('./features/requests/requests.routes').then(
        (routes) => routes.REQUESTS_ROUTES,
      ),
  },
  {
    path: 'audit',
    loadChildren: () =>
      import('./features/audit/audit.routes').then(
        (routes) => routes.AUDIT_ROUTES,
      ),
  },
  {
    path: '**',
    redirectTo: 'academic',
  },
];