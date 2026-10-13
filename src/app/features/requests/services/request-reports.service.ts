import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { Api } from '../../../core/services/api.service';
import { ReportAudience, RequestReport } from '../models/request-report';

const ENDPOINTS: Readonly<Record<ReportAudience, string>> = {
  COLLABORATOR: '/request-reports/collaborator',
  USER: '/request-reports/user',
};

/** Relatórios por período do colaborador e do usuário, em tela e em PDF (RF037, RF047, RNF006). */
@Injectable({ providedIn: 'root' })
export class RequestReports {
  private readonly api = inject(Api);

  /** Datas no formato aaaa-mm-dd; as duas pontas entram no período. */
  load(audience: ReportAudience, from: string, to: string): Observable<RequestReport> {
    return this.api.get(ENDPOINTS[audience], { from, to });
  }

  pdf(audience: ReportAudience, from: string, to: string): Observable<Blob> {
    return this.api.getBlob(`${ENDPOINTS[audience]}.pdf`, { from, to });
  }
}
