export type AuthRole = 'ADMIN' | 'COLLABORATOR' | 'USER';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  tokenType: 'Bearer';
  expiresAt: string;
  roles: AuthRole[];
}

export type AuthSession = LoginResponse;
