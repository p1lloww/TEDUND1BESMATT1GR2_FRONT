import { Routes } from '@angular/router';

import { developmentRoutes } from '../environments/environment';
import { authGuard } from './core/auth/guards/auth.guard';
import { roleGuard } from './core/auth/guards/role.guard';
import { MODULE_ROLES } from './core/auth/models/module-roles';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login',
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/identity/pages/login/login.component').then(
        (component) => component.Login,
      ),
  },
  {
    path: 'esqueci-senha',
    loadComponent: () =>
      import('./features/identity/pages/forgot-password/forgot-password.component').then(
        (component) => component.ForgotPassword,
      ),
  },
  {
    path: 'forgot-password',
    pathMatch: 'full',
    redirectTo: 'esqueci-senha',
  },
  {
    path: 'definir-senha',
    loadComponent: () =>
      import('./features/identity/pages/define-password/define-password.component').then(
        (component) => component.DefinePassword,
      ),
  },
  {
    path: 'access-denied',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/identity/pages/access-denied/access-denied.component').then(
        (component) => component.AccessDenied,
      ),
  },
  {
    path: 'academic',
    canActivate: [authGuard, roleGuard],
    data: { roles: MODULE_ROLES.academic },
    loadChildren: () =>
      import('./features/academic/academic.routes').then(
        (featureRoutes) => featureRoutes.ACADEMIC_ROUTES,
      ),
  },
  {
    path: 'identity',
    canActivate: [authGuard, roleGuard],
    data: { roles: MODULE_ROLES.identity },
    loadChildren: () =>
      import('./features/identity/identity.routes').then(
        (featureRoutes) => featureRoutes.IDENTITY_ROUTES,
      ),
  },
  {
    path: 'spaces',
    canActivate: [authGuard, roleGuard],
    data: { roles: MODULE_ROLES.spaces },
    loadChildren: () =>
      import('./features/spaces/spaces.routes').then(
        (featureRoutes) => featureRoutes.SPACES_ROUTES,
      ),
  },
  {
    path: 'requests',
    canActivate: [authGuard, roleGuard],
    data: { roles: MODULE_ROLES.requests },
    loadChildren: () =>
      import('./features/requests/requests.routes').then(
        (featureRoutes) => featureRoutes.REQUESTS_ROUTES,
      ),
  },
  {
    path: 'audit',
    canActivate: [authGuard, roleGuard],
    data: { roles: MODULE_ROLES.audit },
    loadChildren: () =>
      import('./features/audit/audit.routes').then((featureRoutes) => featureRoutes.AUDIT_ROUTES),
  },
  ...developmentRoutes,
  {
    path: '**',
    redirectTo: 'login',
  },
];
