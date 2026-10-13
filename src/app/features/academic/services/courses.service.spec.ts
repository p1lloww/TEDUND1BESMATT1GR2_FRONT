import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { course, pageOf, shift } from '../testing/academic.fixtures';
import { Courses } from './courses.service';

describe('Courses', () => {
  let service: Courses;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Courses);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should search with the filters and the page, leaving empty filters out (RF020)', () => {
    service
      .search({ acronym: 'ESW', description: '', centerId: 'ca-1', status: '' }, 1, 10)
      .subscribe();

    const request = http.expectOne((req) => req.url === '/api/courses');
    expect(request.request.params.get('acronym')).toBe('ESW');
    expect(request.request.params.get('centerId')).toBe('ca-1');
    expect(request.request.params.has('description')).toBe(false);
    expect(request.request.params.has('status')).toBe(false);
    expect(request.request.params.get('page')).toBe('1');
    expect(request.request.params.get('size')).toBe('10');
    request.flush(pageOf([course()]));
  });

  it('should create, update, deactivate and set the coordinator (RF012 to RF014)', () => {
    service
      .create({ centerId: 'ca-1', acronym: 'ESW', description: 'Eng.', shiftIds: ['turno-1'] })
      .subscribe();
    const create = http.expectOne('/api/courses');
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual({
      centerId: 'ca-1',
      acronym: 'ESW',
      description: 'Eng.',
      shiftIds: ['turno-1'],
    });
    create.flush(course());

    service.update('curso-1', { acronym: 'ESW', description: 'Eng.', shiftIds: [] }).subscribe();
    expect(http.expectOne('/api/courses/curso-1').request.method).toBe('PUT');

    service.deactivate('curso-1').subscribe();
    expect(http.expectOne('/api/courses/curso-1/deactivate').request.method).toBe('PATCH');

    service.assignCoordinator('curso-1', 'doc-1').subscribe();
    const coordinator = http.expectOne('/api/courses/curso-1/coordinator');
    expect(coordinator.request.method).toBe('PUT');
    expect(coordinator.request.body).toEqual({ professorId: 'doc-1' });
  });

  it('should read only the active shifts for the form', () => {
    service.activeShifts().subscribe();

    const request = http.expectOne((req) => req.url === '/api/shifts');
    expect(request.request.params.get('status')).toBe('ACTIVE');
    request.flush([shift()]);
  });

  it('should look for active professors of the course center for the coordinator', () => {
    let names: string[] = [];
    service
      .searchProfessors('ca-1', 'An')
      .subscribe((options) => (names = options.map((o) => o.fullName)));

    const request = http.expectOne((req) => req.url === '/api/professors');
    expect(request.request.params.get('centerId')).toBe('ca-1');
    expect(request.request.params.get('status')).toBe('ACTIVE');
    expect(request.request.params.get('name')).toBe('An');
    request.flush(
      pageOf([{ id: 'doc-1', fullName: 'Ana Souza', registrationNumber: 'M-1', centerName: 'CA' }]),
    );

    expect(names).toEqual(['Ana Souza']);
  });
});
