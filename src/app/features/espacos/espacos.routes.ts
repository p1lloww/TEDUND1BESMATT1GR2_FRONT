import { Routes } from '@angular/router';

export const ESPACOS_ROUTES: Routes = [
  {
    path: '',
    title: 'Espaços',
    data: {
      heading: 'Espaços',
      summary: 'Espaços acadêmicos, laboratórios, computadores e softwares instalados.',
    },
    loadComponent: () =>
      import('../../shared/ui/page-placeholder/page-placeholder').then((m) => m.PagePlaceholder),
  },
];
