import { Routes } from '@angular/router';

export const environment = {
  production: false,
  apiUrl: '/api',
};

/** Rotas que só existem em desenvolvimento: o guia de estilo vivo, em /guia-de-estilo. */
export const developmentRoutes: Routes = [
  {
    path: 'style-guide',
    loadComponent: () =>
      import('../app/features/style-guide/style-guide.component').then(
        (component) => component.StyleGuide,
      ),
  },
];
