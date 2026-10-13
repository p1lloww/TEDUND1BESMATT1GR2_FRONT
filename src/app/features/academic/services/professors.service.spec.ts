import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { createdProfessor, pageOf, professor } from '../testing/academic.fixtures';
import { Professors } from './professors.service';

const DATA = {
  registrationNumber: 'M-100',
  fullName: 'Ana Souza',
  email: 'ana@ucsal.br',
  phone: '71999990000',
};

describe('Professors', () => {
  let service: Professors;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Professors);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should search with the filters and the page (RF020)', () => {
    service
      .search({ name: 'Ana', registrationNumber: '', centerId: '', status: 'ACTIVE' }, 0, 20)
      .subscribe();

    const request = http.expectOne((req) => req.url === '/api/professors');
    expect(request.request.params.get('name')).toBe('Ana');
    expect(request.request.params.get('status')).toBe('ACTIVE');
    expect(request.request.params.has('registrationNumber')).toBe(false);
    request.flush(pageOf([professor()]));
  });

  it('should create the professor with the center (RF015)', () => {
    service.create({ ...DATA, centerId: 'ca-1' }).subscribe();

    const request = http.expectOne('/api/professors');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ ...DATA, centerId: 'ca-1' });
    request.flush(createdProfessor());
  });

  it('should update without the center and deactivate with the reason (RF016, RF017)', () => {
    service.update('doc-1', DATA).subscribe();
    const update = http.expectOne('/api/professors/doc-1');
    expect(update.request.method).toBe('PUT');
    expect(update.request.body).toEqual(DATA);
    update.flush(professor());

    service.deactivate('doc-1', 'Aposentadoria').subscribe();
    const deactivate = http.expectOne('/api/professors/doc-1/deactivate');
    expect(deactivate.request.method).toBe('PATCH');
    expect(deactivate.request.body).toEqual({ reason: 'Aposentadoria' });
    deactivate.flush(professor({ status: 'INACTIVE' }));
  });
});
