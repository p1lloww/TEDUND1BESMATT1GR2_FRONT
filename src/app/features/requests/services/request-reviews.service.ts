import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { Api } from '../../../core/services/api.service';
import { PageResponse } from '../../../shared/models/page';
import { Reservation } from '../models/reservation';
import { SoftwareRequest } from '../models/software-request';

/**
 * Chamadas da análise do colaborador (RF030 a RF036). O CA vem da conta logada: o back-end só
 * devolve e só deixa analisar as solicitações dos espaços desse CA (RN015).
 */
@Injectable({ providedIn: 'root' })
export class RequestReviews {
  private readonly api = inject(Api);

  /** Da data de uso mais próxima para a mais distante (RF030). */
  pendingReservations(page: number, size: number): Observable<PageResponse<Reservation>> {
    return this.api.get('/reservations/pending', { page, size });
  }

  /** O back-end recusa com 409 quando há reserva aprovada sobreposta (RN019). */
  approveReservation(id: string): Observable<Reservation> {
    return this.api.patch(`/reservations/${id}/approve`, null);
  }

  rejectReservation(id: string, justification: string): Observable<Reservation> {
    return this.api.patch(`/reservations/${id}/reject`, { justification });
  }

  pendingSoftware(page: number, size: number): Observable<PageResponse<SoftwareRequest>> {
    return this.api.get('/software-requests/pending', { page, size });
  }

  /** Aprovadas que ainda aguardam o registro da instalação (RF036). */
  approvedSoftware(page: number, size: number): Observable<PageResponse<SoftwareRequest>> {
    return this.api.get('/software-requests/approved', { page, size });
  }

  approveSoftware(id: string): Observable<SoftwareRequest> {
    return this.api.patch(`/software-requests/${id}/approve`, null);
  }

  rejectSoftware(id: string, justification: string): Observable<SoftwareRequest> {
    return this.api.patch(`/software-requests/${id}/reject`, { justification });
  }

  /** Conclui a instalação: os itens entram no inventário do laboratório (RF036). */
  install(id: string): Observable<SoftwareRequest> {
    return this.api.patch(`/software-requests/${id}/install`, null);
  }
}
