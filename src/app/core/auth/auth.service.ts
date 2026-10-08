import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, tap } from 'rxjs';

import { ApiService } from '../http/api.service';
import { LOGIN_URL } from './auth-urls';
import { LoginRequest, LoginResponse, Role, Session, SessionStatus } from './auth.models';
import { isTokenExpired, tokenExpiry } from './token';

const STORAGE_KEY = 'scea.session';
const MAX_TIMER_DELAY = 2_147_000_000;

function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate['token'] === 'string' &&
    typeof candidate['login'] === 'string' &&
    Array.isArray(candidate['roles']) &&
    typeof candidate['mustChangePassword'] === 'boolean'
  );
}

function readStoredSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return isSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredSession(session: Session | null): void {
  try {
    if (session) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } else {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    return;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly state = signal<Session | null>(null);
  private expiryTimer: ReturnType<typeof setTimeout> | undefined;

  readonly session = this.state.asReadonly();
  readonly token = computed(() => this.state()?.token ?? null);
  readonly userLogin = computed(() => this.state()?.login ?? '');
  readonly roles = computed<Role[]>(() => this.state()?.roles ?? []);
  readonly mustChangePassword = computed(() => this.state()?.mustChangePassword ?? false);

  constructor() {
    const stored = readStoredSession();
    if (stored) {
      this.state.set(stored);
      this.scheduleExpiry(stored);
    }
  }

  login(credentials: LoginRequest): Observable<Session> {
    return this.api.post<LoginResponse>('/auth/login', credentials).pipe(
      map((response) => ({
        token: response.token,
        login: credentials.login.trim().toLowerCase(),
        roles: response.roles ?? [],
        mustChangePassword: response.mustChangePassword === true,
      })),
      tap((session) => this.start(session)),
    );
  }

  logout(): Observable<void> {
    if (!this.state()) {
      return of(undefined);
    }
    return this.api.post<unknown>('/auth/logout').pipe(
      map(() => undefined),
      catchError(() => of(undefined)),
      finalize(() => this.clear()),
    );
  }

  expireSession(): void {
    if (!this.state()) {
      return;
    }
    this.clear();
    void this.router.navigate([LOGIN_URL], { queryParams: { sessaoExpirada: 'true' } });
  }

  sessionStatus(): SessionStatus {
    const session = this.state();
    if (!session) {
      return 'none';
    }
    return isTokenExpired(session.token) ? 'expired' : 'active';
  }

  endSession(): void {
    this.clear();
  }

  hasAnyRole(roles: readonly Role[]): boolean {
    const mine = this.roles();
    return roles.some((role) => mine.includes(role));
  }

  private start(session: Session): void {
    this.state.set(session);
    writeStoredSession(session);
    this.scheduleExpiry(session);
  }

  private clear(): void {
    clearTimeout(this.expiryTimer);
    this.expiryTimer = undefined;
    this.state.set(null);
    writeStoredSession(null);
  }

  private scheduleExpiry(session: Session): void {
    clearTimeout(this.expiryTimer);
    const expiry = tokenExpiry(session.token);
    if (expiry === null || expiry <= Date.now()) {
      return;
    }
    const delay = Math.min(expiry - Date.now(), MAX_TIMER_DELAY);
    this.expiryTimer = setTimeout(() => this.expireSession(), delay);
  }
}
