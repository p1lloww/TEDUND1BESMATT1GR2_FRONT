import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, Observable, of } from 'rxjs';

import { Api } from '../../../core/services/api.service';
import { PageResponse } from '../../../shared/models/page';
import { AuditLog, AuditLogFilters, AuditUserOption } from '../models/audit';

/** Quantos usuários o filtro sugere de cada vez. */
const USER_OPTIONS_LIMIT = 20;

interface AccountResponse {
  id: string;
  login: string;
}

interface ProfessorResponse {
  accountId: string;
  fullName: string;
  email: string;
}

/** Consulta dos logs de auditoria (RF022). */
@Injectable({ providedIn: 'root' })
export class AuditLogs {
  private readonly api = inject(Api);
  /** Login de cada conta já consultada; a mesma conta aparece em muitas linhas. */
  private readonly logins = new Map<string, string>();

  search(filters: AuditLogFilters, page: number, size: number): Observable<PageResponse<AuditLog>> {
    return this.api.get('/audit-logs', { ...filters, page, size });
  }

  /** Tipos de entidade que já têm registro, para o filtro. */
  entityTypes(): Observable<string[]> {
    return this.api.get('/audit-logs/entity-types');
  }

  /**
   * Login (e-mail) de cada conta pedida. O log só traz o id da conta; uma conta que não puder
   * ser consultada fica fora do resultado e a tela mostra o id.
   */
  loginsOf(accountIds: readonly string[]): Observable<ReadonlyMap<string, string>> {
    const missing = [...new Set(accountIds)].filter((id) => !this.logins.has(id));

    if (missing.length === 0) {
      return of(this.logins);
    }

    return forkJoin(
      missing.map((id) =>
        this.api.get<AccountResponse>(`/accounts/${id}`).pipe(catchError(() => of(null))),
      ),
    ).pipe(
      map((accounts) => {
        for (const account of accounts) {
          if (account) {
            this.logins.set(account.id, account.login);
          }
        }

        return this.logins;
      }),
    );
  }

  /**
   * Docentes cujo nome contém o texto, para escolher o usuário do filtro. O back-end não lista
   * contas, então uma conta sem docente (o administrador inicial) não aparece aqui.
   */
  searchUsers(name: string): Observable<AuditUserOption[]> {
    return this.api
      .get<PageResponse<ProfessorResponse>>('/professors', {
        name,
        page: 0,
        size: USER_OPTIONS_LIMIT,
      })
      .pipe(
        map((page) =>
          page.content.map(({ accountId, fullName, email }) => ({ accountId, fullName, email })),
        ),
      );
  }
}
