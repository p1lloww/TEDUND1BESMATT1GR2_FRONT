import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { Api } from '../../../core/services/api.service';
import {
  CatalogSpace,
  MyRequest,
  SoftwareRequest,
  SoftwareRequestData,
} from '../models/software-request';

/** Chamadas da solicitação de software do usuário (RF044 a RF046). */
@Injectable({ providedIn: 'root' })
export class SoftwareRequests {
  private readonly api = inject(Api);

  /** As solicitações de software do usuário, da mais recente para a mais antiga. */
  mine(): Observable<MyRequest[]> {
    return this.api
      .get<MyRequest[]>('/my-requests')
      .pipe(map((requests) => requests.filter((request) => request.type === 'SOFTWARE')));
  }

  /** Espaços ativos da IES do usuário (RN030); o `id` do laboratório é o `computerLabId`. */
  spaces(): Observable<CatalogSpace[]> {
    return this.api.get('/spaces/catalog');
  }

  /** Com os itens. Só o autor lê: a de outro autor responde 404. */
  get(id: string): Observable<SoftwareRequest> {
    return this.api.get(`/software-requests/${id}`);
  }

  create(request: SoftwareRequestData): Observable<SoftwareRequest> {
    return this.api.post('/software-requests', request);
  }

  update(id: string, request: SoftwareRequestData): Observable<SoftwareRequest> {
    return this.api.put(`/software-requests/${id}`, request);
  }

  cancel(id: string): Observable<SoftwareRequest> {
    return this.api.patch(`/software-requests/${id}/cancel`, null);
  }
}
