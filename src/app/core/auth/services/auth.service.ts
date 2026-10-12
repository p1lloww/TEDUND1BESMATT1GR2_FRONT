import { computed, inject, Injectable, signal } from '@angular/core';
import { finalize, Observable, tap } from 'rxjs';

import { Api } from '../../services/api.service';
import {
  AuthRole,
  AuthSession,
  DefinePasswordRequest,
  ForgotPasswordRequest,
  LoginRequest,
  LoginResponse,
} from '../models/auth';

@Injectable({
  providedIn: 'root',
})
export class Auth {
  private readonly api = inject(Api);
  private readonly storageKey = 'scea.auth.session';

  private readonly currentSession = signal<AuthSession | null>(this.readStoredSession());

  readonly session = this.currentSession.asReadonly();
  readonly roles = computed(() => this.currentSession()?.roles ?? []);

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.api
      .post<LoginResponse>('/auth/login', credentials)
      .pipe(tap((response) => this.storeSession(response)));
  }

  forgotPassword(request: ForgotPasswordRequest): Observable<void> {
    return this.api.post<void>('/auth/password/forgot', request);
  }

  definePassword(request: DefinePasswordRequest): Observable<void> {
    return this.api.post<void>('/auth/password', request);
  }

  logout(): Observable<void> {
    return this.api.post<void>('/auth/logout', {}).pipe(finalize(() => this.clearSession()));
  }

  accessToken(): string | null {
    const session = this.currentSession();

    if (!session || this.isExpired(session.expiresAt)) {
      this.clearSession();
      return null;
    }

    return session.token;
  }

  isAuthenticated(): boolean {
    return this.accessToken() !== null;
  }

  hasAnyRole(allowedRoles: readonly AuthRole[]): boolean {
    if (!this.isAuthenticated()) {
      return false;
    }

    return allowedRoles.some((role) => this.roles().includes(role));
  }

  /** Primeira tela depois do login, conforme os perfis acumulados. */
  homeRoute(): string {
    if (this.hasAnyRole(['ADMIN'])) {
      return '/academic';
    }

    if (this.hasAnyRole(['COLLABORATOR'])) {
      return '/spaces';
    }

    return '/requests';
  }

  clearSession(): void {
    sessionStorage.removeItem(this.storageKey);
    this.currentSession.set(null);
  }

  private storeSession(session: AuthSession): void {
    sessionStorage.setItem(this.storageKey, JSON.stringify(session));
    this.currentSession.set(session);
  }

  private readStoredSession(): AuthSession | null {
    const storedSession = sessionStorage.getItem(this.storageKey);

    if (!storedSession) {
      return null;
    }

    try {
      const session = JSON.parse(storedSession) as AuthSession;

      if (
        !session.token ||
        !session.expiresAt ||
        !Array.isArray(session.roles) ||
        this.isExpired(session.expiresAt)
      ) {
        sessionStorage.removeItem(this.storageKey);
        return null;
      }

      return session;
    } catch {
      sessionStorage.removeItem(this.storageKey);
      return null;
    }
  }

  private isExpired(expiresAt: string): boolean {
    const expirationTime = Date.parse(expiresAt);

    return Number.isNaN(expirationTime) || expirationTime <= Date.now();
  }
}
