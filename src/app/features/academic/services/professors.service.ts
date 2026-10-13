import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { Api } from '../../../core/services/api.service';
import { PageResponse } from '../../../shared/models/page';
import {
  CreatedProfessor,
  NewProfessor,
  Professor,
  ProfessorData,
  ProfessorFilters,
} from '../models/academic';

/** Chamadas de docente (RF015 a RF018, RF020). */
@Injectable({ providedIn: 'root' })
export class Professors {
  private readonly api = inject(Api);

  search(
    filters: ProfessorFilters,
    page: number,
    size: number,
  ): Observable<PageResponse<Professor>> {
    return this.api.get('/professors', { ...filters, page, size });
  }

  get(id: string): Observable<Professor> {
    return this.api.get(`/professors/${id}`);
  }

  /** Cria o docente e a conta dele; o convite vai para o e-mail de contato (D25). */
  create(professor: NewProfessor): Observable<CreatedProfessor> {
    return this.api.post('/professors', professor);
  }

  update(id: string, professor: ProfessorData): Observable<Professor> {
    return this.api.put(`/professors/${id}`, professor);
  }

  /** Inativa com o motivo, que vai para o histórico (RF017, RN009). */
  deactivate(id: string, reason: string): Observable<Professor> {
    return this.api.patch(`/professors/${id}/deactivate`, { reason });
  }
}
