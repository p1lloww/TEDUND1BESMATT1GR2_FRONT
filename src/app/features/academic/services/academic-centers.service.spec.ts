import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { academicCenter, pageOf } from '../testing/academic.fixtures';
import { ProfessorOption } from '../models/academic';
import { AcademicCenters } from './academic-centers.service';

describe('AcademicCenters', () => {
  let service: AcademicCenters;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AcademicCenters);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should search by name, institution and status (RF020)', () => {
    service.search({ name: 'Engenharias', institutionId: 'ies-1', status: '' }, 0, 20).subscribe();

    const request = http.expectOne((candidate) => candidate.url === '/api/academic-centers');

    expect(request.request.params.get('name')).toBe('Engenharias');
    expect(request.request.params.get('institutionId')).toBe('ies-1');
    expect(request.request.params.has('status')).toBe(false);
    request.flush(pageOf([academicCenter()]));
  });

  it('should create a center with its institution (RF009)', () => {
    const data = {
      institutionId: 'ies-1',
      name: 'Escola de Engenharias',
      centralEmail: 'engenharias@ucsal.br',
      centralPhone: '71988887777',
    };
    service.create(data).subscribe();

    const request = http.expectOne('/api/academic-centers');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(data);
    request.flush(academicCenter());
  });

  it('should update a center without sending the institution (RF010, D27)', () => {
    const data = {
      name: 'Escola de Engenharias',
      centralEmail: 'engenharias@ucsal.br',
      centralPhone: '71988887777',
    };
    service.update('ca-1', data).subscribe();

    const request = http.expectOne('/api/academic-centers/ca-1');

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(data);
    request.flush(academicCenter());
  });

  it('should deactivate a center (RF011)', () => {
    service.deactivate('ca-1').subscribe();

    const request = http.expectOne('/api/academic-centers/ca-1/deactivate');

    expect(request.request.method).toBe('PATCH');
    request.flush(academicCenter({ status: 'INACTIVE' }));
  });

  it('should assign the coordinator by the professor id (RF009)', () => {
    service.assignCoordinator('ca-1', 'prof-7').subscribe();

    const request = http.expectOne('/api/academic-centers/ca-1/coordinator');

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ professorId: 'prof-7' });
    request.flush(academicCenter());
  });

  it('should look for the active professors of the center by name and return only the list', () => {
    let options: ProfessorOption[] = [];
    service.searchProfessors('ca-1', 'Maria').subscribe((found) => (options = found));

    const request = http.expectOne((candidate) => candidate.url === '/api/professors');

    expect(request.request.params.get('name')).toBe('Maria');
    expect(request.request.params.get('centerId')).toBe('ca-1');
    expect(request.request.params.get('status')).toBe('ACTIVE');
    expect(request.request.params.get('page')).toBe('0');

    request.flush(
      pageOf([
        { id: 'prof-7', fullName: 'Maria Souza', registrationNumber: '1001', centerName: 'EECE' },
      ]),
    );

    expect(options.map((option) => option.fullName)).toEqual(['Maria Souza']);
  });
});
