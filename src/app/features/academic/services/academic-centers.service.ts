import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { Api } from '../../../core/services/api.service';
import { PageResponse } from '../../../shared/models/page';
import {
  AcademicCenter,
  AcademicCenterData,
  AcademicCenterFilters,
  NewAcademicCenter,
  ProfessorOption,
} from '../models/academic';

/** Quantos docentes a escolha do coordenador mostra de cada vez. */
const PROFESSOR_OPTIONS_LIMIT = 20;

/** Chamadas de CA e de coordenador (RF009 a RF011, RF020). */
@Injectable({ providedIn: 'root' })
export class AcademicCenters {
  private readonly api = inject(Api);

  search(
    filters: AcademicCenterFilters,
    page: number,
    size: number,
  ): Observable<PageResponse<AcademicCenter>> {
    return this.api.get('/academic-centers', { ...filters, page, size });
  }

  get(id: string): Observable<AcademicCenter> {
    return this.api.get(`/academic-centers/${id}`);
  }

  create(center: NewAcademicCenter): Observable<AcademicCenter> {
    return this.api.post('/academic-centers', center);
  }

  update(id: string, center: AcademicCenterData): Observable<AcademicCenter> {
    return this.api.put(`/academic-centers/${id}`, center);
  }

  deactivate(id: string): Observable<AcademicCenter> {
    return this.api.patch(`/academic-centers/${id}/deactivate`, null);
  }

  assignCoordinator(id: string, professorId: string): Observable<AcademicCenter> {
    return this.api.put(`/academic-centers/${id}/coordinator`, { professorId });
  }

  /**
   * Docentes ativos do CA cujo nome contém o texto, para a escolha do coordenador. A busca já
   * traz só os do CA porque o back-end recusa os demais; quem decide continua sendo ele.
   */
  searchProfessors(centerId: string, name: string): Observable<ProfessorOption[]> {
    return this.api
      .get<PageResponse<ProfessorOption>>('/professors', {
        name,
        centerId,
        status: 'ACTIVE',
        page: 0,
        size: PROFESSOR_OPTIONS_LIMIT,
      })
      .pipe(map((page) => page.content));
  }
}
