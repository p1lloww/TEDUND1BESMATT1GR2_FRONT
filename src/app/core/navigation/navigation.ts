import { Role } from '../auth/auth.models';

export interface MenuItem {
  label: string;
  path: string;
  description?: string;
  roles?: readonly Role[];
}

export const FEATURE_ROLES = {
  estrutura: ['ADMIN'],
  espacos: ['COLLABORATOR', 'USER'],
  solicitacoes: ['USER', 'COLLABORATOR'],
  auditoria: ['ADMIN'],
} as const satisfies Record<string, readonly Role[]>;

export const MENU_ITEMS: readonly MenuItem[] = [
  { label: 'Início', path: '/inicio' },
  {
    label: 'Estrutura Acadêmica',
    path: '/estrutura',
    description: 'IES, centros acadêmicos, cursos e docentes.',
    roles: FEATURE_ROLES.estrutura,
  },
  {
    label: 'Espaços',
    path: '/espacos',
    description: 'Salas, laboratórios e auditórios.',
    roles: FEATURE_ROLES.espacos,
  },
  {
    label: 'Solicitações',
    path: '/solicitacoes',
    description: 'Reservas de espaço e instalação de software.',
    roles: FEATURE_ROLES.solicitacoes,
  },
  {
    label: 'Auditoria',
    path: '/auditoria',
    description: 'Registros de operações realizadas no sistema.',
    roles: FEATURE_ROLES.auditoria,
  },
];
