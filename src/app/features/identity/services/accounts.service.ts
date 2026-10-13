import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { AuthRole } from '../../../core/auth/models/auth';
import { Api } from '../../../core/services/api.service';
import { Account, PasswordLink } from '../models/account';

/** Conta de acesso do docente: perfis e link de senha, só do administrador (RF019, IDA-05, IDA-09). */
@Injectable({ providedIn: 'root' })
export class Accounts {
  private readonly api = inject(Api);

  get(id: string): Observable<Account> {
    return this.api.get(`/accounts/${id}`);
  }

  grant(id: string, role: AuthRole): Observable<Account> {
    return this.api.put(`/accounts/${id}/roles/${role}`, null);
  }

  revoke(id: string, role: AuthRole): Observable<Account> {
    return this.api.patch(`/accounts/${id}/roles/${role}/revoke`, null);
  }

  /**
   * Reenvia o convite (conta sem senha) ou envia o link de redefinição (conta com senha). Quem
   * escolhe o tipo é o back-end, pela situação da conta (D25).
   */
  sendPasswordLink(id: string): Observable<PasswordLink> {
    return this.api.post(`/accounts/${id}/password-link`, null);
  }
}
