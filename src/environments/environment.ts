import { Routes } from '@angular/router';

export const environment = {
  production: true,
  apiUrl: '/api',
};

/** Rotas que só existem em desenvolvimento; em produção, nenhuma. */
export const developmentRoutes: Routes = [];
