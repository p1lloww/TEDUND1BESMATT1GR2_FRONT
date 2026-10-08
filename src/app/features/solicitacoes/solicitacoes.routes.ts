import { Routes } from '@angular/router';

export const SOLICITACOES_ROUTES: Routes = [
  {
    path: '',
    title: 'Solicitações',
    data: {
      heading: 'Solicitações',
      summary: 'Reservas de espaço e solicitações de instalação de software.',
    },
    loadComponent: () =>
      import('../../shared/ui/page-placeholder/page-placeholder').then((m) => m.PagePlaceholder),
  },
];
