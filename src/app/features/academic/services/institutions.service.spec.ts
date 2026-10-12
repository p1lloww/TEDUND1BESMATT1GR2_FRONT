import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { institutionDetails, institutionSummary, pageOf } from '../testing/academic.fixtures';
import { Institutions } from './institutions.service';

describe('Institutions', () => {
  let service: Institutions;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(Institutions);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should search with the filled filters and the page (RF020)', () => {
    let total = -1;
    service
      .search({ name: 'Católica', acronym: '', status: 'ACTIVE' }, 1, 20)
      .subscribe((page) => (total = page.totalElements));

    const request = http.expectOne((candidate) => candidate.url === '/api/institutions');

    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('name')).toBe('Católica');
    expect(request.request.params.has('acronym')).toBe(false);
    expect(request.request.params.get('status')).toBe('ACTIVE');
    expect(request.request.params.get('page')).toBe('1');
    expect(request.request.params.get('size')).toBe('20');

    request.flush(pageOf([institutionSummary()]));

    expect(total).toBe(1);
  });

  it('should create with the rector when it was informed (RF004, RF005)', () => {
    const data = {
      acronym: 'UCSAL',
      name: 'Universidade Católica do Salvador',
      centralEmail: 'contato@ucsal.br',
      centralPhone: '7132038800',
      rectorName: 'Maria Souza',
    };
    service.create(data).subscribe();

    const request = http.expectOne('/api/institutions');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(data);
    request.flush(institutionDetails());
  });

  it('should update the data of an institution (RF007)', () => {
    const data = {
      acronym: 'UCSAL',
      name: 'Universidade Católica do Salvador',
      centralEmail: 'contato@ucsal.br',
      centralPhone: '7132038800',
    };
    service.update('ies-1', data).subscribe();

    const request = http.expectOne('/api/institutions/ies-1');

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(data);
    request.flush(institutionDetails());
  });

  it('should deactivate an institution (RF008)', () => {
    service.deactivate('ies-1').subscribe();

    const request = http.expectOne('/api/institutions/ies-1/deactivate');

    expect(request.request.method).toBe('PATCH');
    request.flush(institutionDetails({ status: 'INACTIVE' }));
  });

  it('should register the rector (RF005)', () => {
    service.appointRector('ies-1', 'Ana Ribeiro').subscribe();

    const request = http.expectOne('/api/institutions/ies-1/rector');

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ name: 'Ana Ribeiro' });
    request.flush(institutionDetails());
  });

  it('should add a pro-rectorate with its pro-rector (RF006)', () => {
    service.addProRectorate('ies-1', 'Pró-Reitoria de Pesquisa', 'Carlos Lima').subscribe();

    const request = http.expectOne('/api/institutions/ies-1/pro-rectorates');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      name: 'Pró-Reitoria de Pesquisa',
      proRectorName: 'Carlos Lima',
    });
    request.flush(institutionDetails());
  });

  it('should rename a pro-rectorate, appoint its pro-rector and deactivate it (RF007)', () => {
    service.renameProRectorate('ies-1', 'pr-1', 'Pró-Reitoria de Ensino').subscribe();
    const rename = http.expectOne('/api/institutions/ies-1/pro-rectorates/pr-1');
    expect(rename.request.method).toBe('PUT');
    expect(rename.request.body).toEqual({ name: 'Pró-Reitoria de Ensino' });
    rename.flush(institutionDetails());

    service.appointProRector('ies-1', 'pr-1', 'Ana Ribeiro').subscribe();
    const appoint = http.expectOne('/api/institutions/ies-1/pro-rectorates/pr-1/pro-rector');
    expect(appoint.request.method).toBe('PUT');
    expect(appoint.request.body).toEqual({ name: 'Ana Ribeiro' });
    appoint.flush(institutionDetails());

    service.deactivateProRectorate('ies-1', 'pr-1').subscribe();
    const deactivate = http.expectOne('/api/institutions/ies-1/pro-rectorates/pr-1/deactivate');
    expect(deactivate.request.method).toBe('PATCH');
    deactivate.flush(institutionDetails());
  });
});
