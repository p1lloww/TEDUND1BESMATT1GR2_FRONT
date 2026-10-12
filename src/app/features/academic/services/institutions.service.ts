import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { Api } from '../../../core/services/api.service';
import { PageResponse } from '../../../shared/models/page';
import {
  InstitutionData,
  InstitutionDetails,
  InstitutionFilters,
  InstitutionSummary,
  NewInstitution,
} from '../models/academic';

/** Chamadas de IES, reitor e pró-reitorias (RF004 a RF008, RF020). */
@Injectable({ providedIn: 'root' })
export class Institutions {
  private readonly api = inject(Api);

  search(
    filters: InstitutionFilters,
    page: number,
    size: number,
  ): Observable<PageResponse<InstitutionSummary>> {
    return this.api.get('/institutions', { ...filters, page, size });
  }

  get(id: string): Observable<InstitutionDetails> {
    return this.api.get(`/institutions/${id}`);
  }

  create(institution: NewInstitution): Observable<InstitutionDetails> {
    return this.api.post('/institutions', institution);
  }

  update(id: string, institution: InstitutionData): Observable<InstitutionDetails> {
    return this.api.put(`/institutions/${id}`, institution);
  }

  deactivate(id: string): Observable<InstitutionDetails> {
    return this.api.patch(`/institutions/${id}/deactivate`, null);
  }

  appointRector(id: string, name: string): Observable<InstitutionDetails> {
    return this.api.put(`/institutions/${id}/rector`, { name });
  }

  addProRectorate(id: string, name: string, proRectorName: string): Observable<InstitutionDetails> {
    return this.api.post(`/institutions/${id}/pro-rectorates`, { name, proRectorName });
  }

  renameProRectorate(
    id: string,
    proRectorateId: string,
    name: string,
  ): Observable<InstitutionDetails> {
    return this.api.put(`/institutions/${id}/pro-rectorates/${proRectorateId}`, { name });
  }

  appointProRector(
    id: string,
    proRectorateId: string,
    name: string,
  ): Observable<InstitutionDetails> {
    return this.api.put(`/institutions/${id}/pro-rectorates/${proRectorateId}/pro-rector`, {
      name,
    });
  }

  deactivateProRectorate(id: string, proRectorateId: string): Observable<InstitutionDetails> {
    return this.api.patch(`/institutions/${id}/pro-rectorates/${proRectorateId}/deactivate`, null);
  }
}
