import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { RequestReport } from '../models/request-report';
import { requestReport } from '../testing/requests.fixtures';
import { RequestReports } from './request-reports.service';

describe('RequestReports', () => {
  let service: RequestReports;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(RequestReports);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should read the report of the collaborator for the period (RF037)', () => {
    let report: RequestReport | undefined;
    service.load('COLLABORATOR', '2026-10-01', '2026-10-13').subscribe((body) => (report = body));

    const request = http.expectOne(
      (candidate) => candidate.url === '/api/request-reports/collaborator',
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('from')).toBe('2026-10-01');
    expect(request.request.params.get('to')).toBe('2026-10-13');
    request.flush(requestReport());
    expect(report?.spaces).toHaveLength(1);
  });

  it('should read the report of the user for the period (RF047)', () => {
    service.load('USER', '2026-09-01', '2026-09-30').subscribe();

    const request = http.expectOne((candidate) => candidate.url === '/api/request-reports/user');

    expect(request.request.params.get('from')).toBe('2026-09-01');
    expect(request.request.params.get('to')).toBe('2026-09-30');
    request.flush(requestReport({ audience: 'USER', spaces: [] }));
  });

  it('should download the PDF of each report as a file (RNF006)', () => {
    service.pdf('COLLABORATOR', '2026-10-01', '2026-10-13').subscribe();
    service.pdf('USER', '2026-10-01', '2026-10-13').subscribe();

    const collaborator = http.expectOne(
      (candidate) => candidate.url === '/api/request-reports/collaborator.pdf',
    );
    const user = http.expectOne((candidate) => candidate.url === '/api/request-reports/user.pdf');

    expect(collaborator.request.responseType).toBe('blob');
    expect(collaborator.request.params.get('from')).toBe('2026-10-01');
    expect(user.request.params.get('to')).toBe('2026-10-13');
    collaborator.flush(new Blob(['%PDF']));
    user.flush(new Blob(['%PDF']));
  });
});
