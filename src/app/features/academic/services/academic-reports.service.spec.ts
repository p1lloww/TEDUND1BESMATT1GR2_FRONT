import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AcademicStructureReport, ProfessorsReport } from '../models/academic-report';
import { professorsReport, structureReport } from '../testing/academic.fixtures';
import { AcademicReports } from './academic-reports.service';

describe('AcademicReports', () => {
  let service: AcademicReports;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AcademicReports);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should read the report of the academic structure (RF023)', () => {
    let report: AcademicStructureReport | undefined;
    service.structure().subscribe((answer) => (report = answer));

    const request = http.expectOne('/api/academic-reports/structure');
    expect(request.request.method).toBe('GET');
    request.flush(structureReport());

    expect(report).toEqual(structureReport());
  });

  it('should read the report of the registered professors (RF024)', () => {
    let report: ProfessorsReport | undefined;
    service.professors().subscribe((answer) => (report = answer));

    http.expectOne('/api/academic-reports/professors').flush(professorsReport());

    expect(report?.totalProfessors).toBe(2);
  });

  it('should ask for the PDF of each report as a file (RNF006)', () => {
    const files: Blob[] = [];
    service.pdf('structure').subscribe((file) => files.push(file));
    service.pdf('professors').subscribe((file) => files.push(file));

    const structure = http.expectOne('/api/academic-reports/structure.pdf');
    const professors = http.expectOne('/api/academic-reports/professors.pdf');
    expect(structure.request.responseType).toBe('blob');
    expect(professors.request.responseType).toBe('blob');
    structure.flush(new Blob(['%PDF']));
    professors.flush(new Blob(['%PDF']));

    expect(files).toHaveLength(2);
  });
});
