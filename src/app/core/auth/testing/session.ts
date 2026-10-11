import { AuthRole, AuthSession } from '../models/auth';

export const SESSION_STORAGE_KEY = 'scea.auth.session';

/** Sessão de teste; `expiresInMs` negativo simula um token já vencido. */
export function buildSession(roles: AuthRole[], expiresInMs = 60_000): AuthSession {
  return {
    token: 'jwt-token',
    tokenType: 'Bearer',
    expiresAt: new Date(Date.now() + expiresInMs).toISOString(),
    roles,
  };
}

export function storeSession(session: AuthSession): void {
  sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
}
