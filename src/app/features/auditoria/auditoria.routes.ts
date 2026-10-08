import { Routes } from '@angular/router';

export const AUDITORIA_ROUTES: Routes = [
  {
    path: '',
    title: 'Auditoria',
    data: {
      heading: 'Auditoria',
      summary: 'Consulta aos registros de auditoria do sistema.',
    },
    loadComponent: () =>
      import('../../shared/ui/page-placeholder/page-placeholder').then((m) => m.PagePlaceholder),
  },
];
