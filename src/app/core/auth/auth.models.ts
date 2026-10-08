export type Role = 'ADMIN' | 'COLLABORATOR' | 'USER';

export const ROLE_LABELS: Readonly<Record<Role, string>> = {
  ADMIN: 'Administrador',
  COLLABORATOR: 'Colaborador',
  USER: 'Usuário',
};

export interface LoginRequest {
  login: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  roles: Role[];
  mustChangePassword: boolean;
}

export interface Session {
  token: string;
  login: string;
  roles: Role[];
  mustChangePassword: boolean;
}

export type SessionStatus = 'active' | 'expired' | 'none';
