import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { apiErrorBody, institutionSummary, pageOf } from '../../testing/academic.fixtures';
import { PageDriver } from '../../../../shared/testing/page-driver';
import { InstitutionList } from './institution-list.component';

describe('InstitutionList', () => {
  let http: HttpTestingController;
  let page: PageDriver<InstitutionList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InstitutionList],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    page = new PageDriver(TestBed.createComponent(InstitutionList));
    page.fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
  });

  function expectSearch() {
    return http.expectOne((candidate) => candidate.url === '/api/institutions');
  }

  it('should list the institutions with rector, contact and status', async () => {
    expectSearch().flush(
      pageOf([
        institutionSummary(),
        institutionSummary({
          id: 'ies-2',
          acronym: 'UCB',
          name: 'Universidade Católica de Brasília',
          status: 'INACTIVE',
          currentRectorName: null,
        }),
      ]),
    );
    await page.settle();

    const rows = page.rows();

    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain('UCSAL');
    expect(rows[0]).toContain('Universidade Católica do Salvador');
    expect(rows[0]).toContain('Maria Souza');
    expect(rows[0]).toContain('(71) 3203-8800');
    expect(rows[0]).toContain('Ativo');
    expect(rows[1]).toContain('Não registrado');
    expect(rows[1]).toContain('Inativo');
  });

  it('should link each row to the page of the institution', async () => {
    expectSearch().flush(pageOf([institutionSummary()]));
    await page.settle();

    expect(page.button('Abrir').getAttribute('href')).toBe('/ies-1');
  });

  it('should search again from the first page with the typed filters', async () => {
    expectSearch().flush(pageOf([institutionSummary()]));
    await page.settle();

    await page.type('input[formControlName="name"]', '  Católica ');
    await page.type('input[formControlName="acronym"]', 'UC');
    await page.click('Filtrar');

    const request = expectSearch();

    expect(request.request.params.get('name')).toBe('Católica');
    expect(request.request.params.get('acronym')).toBe('UC');
    expect(request.request.params.get('page')).toBe('0');
    request.flush(pageOf([]));
  });

  it('should clear the filters and search again', async () => {
    expectSearch().flush(pageOf([]));
    await page.settle();
    await page.type('input[formControlName="name"]', 'Católica');
    await page.click('Filtrar');
    expectSearch().flush(pageOf([]));

    await page.click('Limpar filtros');

    const request = expectSearch();

    expect(request.request.params.has('name')).toBe(false);
    expect(page.input('input[formControlName="name"]').value).toBe('');
    request.flush(pageOf([]));
  });

  it('should say what to do when nothing was found', async () => {
    expectSearch().flush(pageOf([]));
    await page.settle();

    expect(page.text).toContain('Nenhuma IES encontrada. Ajuste os filtros ou cadastre uma IES.');
  });

  it('should show the failure when the list cannot be loaded', async () => {
    expectSearch().flush(apiErrorBody(500, 'Erro interno.'), {
      status: 500,
      statusText: 'Server Error',
    });
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain('Erro interno.');
  });
});
