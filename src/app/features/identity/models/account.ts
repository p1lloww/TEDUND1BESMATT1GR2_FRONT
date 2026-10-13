import { AuthRole } from '../../../core/auth/models/auth';

/** Conta de acesso como o administrador a vê (RF019, EST-11). Nenhuma senha nem token (RNF009). */
export interface Account {
  id: string;
  login: string;
  active: boolean;
  roles: AuthRole[];
  /** false enquanto o convite está pendente (D25). */
  passwordDefined: boolean;
}

/** Para que serve o link enviado: convite (sem senha ainda) ou redefinição (IDA-09). */
export type PasswordLinkPurpose = 'INVITE' | 'RESET';

export interface PasswordLink {
  purpose: PasswordLinkPurpose;
  /** false quando o e-mail não saiu (IDA-11). */
  emailSent: boolean;
}

export const ROLE_OPTIONS: readonly { value: AuthRole; label: string; description: string }[] = [
  { value: 'USER', label: 'Usuário', description: 'Solicita reservas e softwares.' },
  {
    value: 'COLLABORATOR',
    label: 'Colaborador',
    description: 'Mantém os espaços do CA e analisa as solicitações.',
  },
  { value: 'ADMIN', label: 'Administrador', description: 'Administração central do sistema.' },
];

export function roleLabel(role: AuthRole): string {
  return ROLE_OPTIONS.find((option) => option.value === role)?.label ?? role;
}
