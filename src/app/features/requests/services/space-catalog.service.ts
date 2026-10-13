import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { Api } from '../../../core/services/api.service';
import { Availability, AvailabilityQuery, CatalogSpaceDetails } from '../models/space-catalog';

/** Consulta de espaços e de disponibilidade do usuário (RF038). */
@Injectable({ providedIn: 'root' })
export class SpaceCatalog {
  private readonly api = inject(Api);

  /**
   * Espaços ativos da IES do usuário (RN030). Os períodos reservados vão de `from` a `to`; sem
   * `from`, o back-end usa hoje, e sem `to` não há limite (D39).
   */
  list(from?: string, to?: string): Observable<CatalogSpaceDetails[]> {
    return this.api.get('/spaces/catalog', { from, to });
  }

  /** Quem calcula a sobreposição é o back-end (RN019, RNF022); um espaço por chamada. */
  availability(spaceId: string, query: AvailabilityQuery): Observable<Availability> {
    return this.api.get('/reservations/availability', { spaceId, ...query });
  }
}
