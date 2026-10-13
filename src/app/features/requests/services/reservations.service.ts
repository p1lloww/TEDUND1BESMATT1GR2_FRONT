import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { Api } from '../../../core/services/api.service';
import { MyRequest } from '../models/software-request';
import {
  MyReservation,
  Reservation,
  ReservationData,
  ReservationSpace,
} from '../models/reservation';

/** Chamadas das reservas do usuário (RF039 a RF043). */
@Injectable({ providedIn: 'root' })
export class Reservations {
  private readonly api = inject(Api);

  mine(): Observable<MyReservation[]> {
    return this.api
      .get<MyRequest[]>('/my-requests')
      .pipe(
        map((requests) =>
          requests.filter((request): request is MyReservation => request.type === 'RESERVATION'),
        ),
      );
  }

  /** Espaços ativos da IES do usuário (RN030). */
  spaces(): Observable<ReservationSpace[]> {
    return this.api.get('/spaces/catalog');
  }

  create(request: ReservationData): Observable<Reservation> {
    return this.api.post('/reservations', request);
  }

  update(id: string, request: ReservationData): Observable<Reservation> {
    return this.api.put(`/reservations/${id}`, request);
  }

  cancel(id: string): Observable<Reservation> {
    return this.api.patch(`/reservations/${id}/cancel`, null);
  }

  confirmRelease(id: string): Observable<Reservation> {
    return this.api.patch(`/reservations/${id}/release`, null);
  }
}
