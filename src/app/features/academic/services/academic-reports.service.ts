import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { Api } from '../../../core/services/api.service';
import {
  AcademicReportKind,
  AcademicStructureReport,
  ProfessorsReport,
} from '../models/academic-report';

const ENDPOINTS: Readonly<Record<AcademicReportKind, string>> = {
  structure: '/academic-reports/structure',
  professors: '/academic-reports/professors',
};

/** Relatórios do administrador, em tela e em PDF (RF023, RF024, RNF006). */
@Injectable({ providedIn: 'root' })
export class AcademicReports {
  private readonly api = inject(Api);

  structure(): Observable<AcademicStructureReport> {
    return this.api.get(ENDPOINTS.structure);
  }

  professors(): Observable<ProfessorsReport> {
    return this.api.get(ENDPOINTS.professors);
  }

  /** Cada chamada é uma emissão nova: a data e hora do PDF são as do momento do download (RN010). */
  pdf(kind: AcademicReportKind): Observable<Blob> {
    return this.api.getBlob(`${ENDPOINTS[kind]}.pdf`);
  }
}
