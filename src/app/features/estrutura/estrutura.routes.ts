import { Routes } from '@angular/router';

export const ESTRUTURA_ROUTES: Routes = [
  {
    path: '',
    title: 'Estrutura Acadêmica',
    data: {
      heading: 'Estrutura Acadêmica',
      summary: 'IES, pró-reitorias, centros acadêmicos, cursos e docentes.',
    },
    loadComponent: () =>
      import('../../shared/ui/page-placeholder/page-placeholder').then((m) => m.PagePlaceholder),
  },
];
