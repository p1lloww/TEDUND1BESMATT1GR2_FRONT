import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, of, throwError } from 'rxjs';

import { Api } from '../../../core/services/api.service';
import {
  ComputerLab,
  ComputerType,
  InstalledSoftware,
  InstalledSoftwareData,
  NewSpace,
  Space,
  SpaceData,
  SpaceDeactivation,
} from '../models/space';

/** Chamadas de espaço, laboratório de informática e softwares do colaborador (RF025 a RF029). */
@Injectable({ providedIn: 'root' })
export class Spaces {
  private readonly api = inject(Api);

  /** Os espaços do CA do colaborador: sem `centerId`, o back-end usa o da conta (RN015). */
  list(): Observable<Space[]> {
    return this.api.get('/spaces');
  }

  get(id: string): Observable<Space> {
    return this.api.get(`/spaces/${id}`);
  }

  create(space: NewSpace): Observable<Space> {
    return this.api.post('/spaces', space);
  }

  update(id: string, space: SpaceData): Observable<Space> {
    return this.api.put(`/spaces/${id}`, space);
  }

  /**
   * Sem `confirmed`, nada muda: a resposta é a prévia, com as reservas afetadas. Com `confirmed`,
   * o espaço é inativado (D38).
   */
  deactivate(id: string, reason: string, confirmed: boolean): Observable<SpaceDeactivation> {
    return this.api.patch(`/spaces/${id}/deactivate`, { reason, confirmed });
  }

  /** null quando o espaço não é laboratório de informática (o back-end responde 404). */
  computerLab(id: string): Observable<ComputerLab | null> {
    return this.api
      .get<ComputerLab>(`/spaces/${id}/computer-lab`)
      .pipe(
        catchError((error: HttpErrorResponse) =>
          error.status === 404 ? of(null) : throwError(() => error),
        ),
      );
  }

  /** Marca o laboratório como de informática ou troca o tipo de computador (RF026). */
  setComputerType(id: string, computerTypeId: string): Observable<ComputerLab> {
    return this.api.put(`/spaces/${id}/computer-lab`, { computerTypeId });
  }

  /** Os tipos que um laboratório pode receber: só os ativos da lista configurável. */
  activeComputerTypes(): Observable<ComputerType[]> {
    return this.api.get('/computer-types', { status: 'ACTIVE' });
  }

  software(labId: string): Observable<InstalledSoftware[]> {
    return this.api.get(`/spaces/${labId}/software`);
  }

  registerSoftware(labId: string, software: InstalledSoftwareData): Observable<InstalledSoftware> {
    return this.api.post(`/spaces/${labId}/software`, software);
  }

  updateSoftware(
    labId: string,
    softwareId: string,
    software: InstalledSoftwareData,
  ): Observable<InstalledSoftware> {
    return this.api.put(`/spaces/${labId}/software/${softwareId}`, software);
  }
}
