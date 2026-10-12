import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { academicCenter, institutionSummary, pageOf } from '../../testing/academic.fixtures';
import { PageDriver } from '../../../../shared/testing/page-driver';
import { CenterList } from './center-list.component';

describe('CenterList', () => {
  let http: HttpTestingController;
  let page: PageDriver<CenterList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CenterList],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    page = new PageDriver(TestBed.createComponent(CenterList));
    page.fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
  });

  function expectCenters() {
    return http.expectOne((candidate) => candidate.url === '/api/academic-centers');
  }

  function expectInstitutions() {
    return http.expectOne((candidate) => candidate.url === '/api/institutions');
  }

  it('should list the centers with institution, coordinator and status', async () => {
    expectInstitutions().flush(pageOf([institutionSummary()]));
    expectCenters().flush(
      pageOf([
        academicCenter({
          currentCoordinator: {
            id: 'c-1',
            professorId: 'prof-7',
            professorName: 'Maria Souza',
            startedAt: '2026-10-05',
            endedAt: null,
          },
        }),
        academicCenter({ id: 'ca-2', name: 'Escola de Saúde', status: 'INACTIVE' }),
      ]),
    );
    await page.settle();

    const rows = page.rows();

    expect(rows[0]).toContain('Escola de Engenharias');
    expect(rows[0]).toContain('UCSAL');
    expect(rows[0]).toContain('Maria Souza');
    expect(rows[0]).toContain('(71) 98888-7777');
    expect(rows[1]).toContain('Não definido');
    expect(rows[1]).toContain('Inativo');
  });

  it('should ask for every institution to fill the filter', () => {
    const request = expectInstitutions();

    expect(request.request.params.get('size')).toBe('100');
    expect(request.request.params.has('status')).toBe(false);
    request.flush(pageOf([institutionSummary()]));
    expectCenters().flush(pageOf([]));
  });

  it('should filter by name from the first page', async () => {
    expectInstitutions().flush(pageOf([]));
    expectCenters().flush(pageOf([]));
    await page.settle();

    await page.type('input[formControlName="name"]', ' Engenharias ');
    await page.click('Filtrar');

    const request = expectCenters();

    expect(request.request.params.get('name')).toBe('Engenharias');
    expect(request.request.params.get('page')).toBe('0');
    request.flush(pageOf([]));
  });

  it('should still list the centers when the institutions of the filter fail to load', async () => {
    expectInstitutions().flush(null, { status: 500, statusText: 'Server Error' });
    expectCenters().flush(pageOf([academicCenter()]));
    await page.settle();

    expect(page.rows()).toHaveLength(1);
    expect(page.element.querySelector('app-alert')).toBeNull();
  });

  it('should say what to do when nothing was found', async () => {
    expectInstitutions().flush(pageOf([]));
    expectCenters().flush(pageOf([]));
    await page.settle();

    expect(page.text).toContain(
      'Nenhum centro acadêmico encontrado. Ajuste os filtros ou cadastre um CA.',
    );
  });
});
