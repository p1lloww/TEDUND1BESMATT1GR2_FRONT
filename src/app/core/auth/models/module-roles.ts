import { AuthRole } from './auth';

/**
 * Perfis que enxergam cada módulo no front. Usado pelas rotas e pelo menu, para os dois não
 * divergirem. É só apresentação: quem autoriza de verdade é o back-end (RNF022).
 */
export const MODULE_ROLES = {
  academic: ['ADMIN'],
  identity: ['ADMIN'],
  spaces: ['COLLABORATOR'],
  requests: ['USER', 'COLLABORATOR'],
  audit: ['ADMIN'],
} as const satisfies Record<string, readonly AuthRole[]>;
