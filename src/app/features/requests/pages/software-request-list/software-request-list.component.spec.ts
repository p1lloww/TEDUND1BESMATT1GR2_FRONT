import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { PageDriver } from '../../../../shared/testing/page-driver';
import { apiErrorBody, catalogSpace, myRequest } from '../../testing/requests.fixtures';
import { SoftwareRequestList } from './software-request-list.component';

describe('SoftwareRequestList', () => {
  let http: HttpTestingController;
  let page: PageDriver<SoftwareRequestList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SoftwareRequestList],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    page = new PageDriver(TestBed.createComponent(SoftwareRequestList));
    page.fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
  });

  it('should list only the software requests, with lab, date, status and justification', async () => {
    http.expectOne('/api/my-requests').flush([
      myRequest(),
      myRequest({ id: 'res-1', type: 'RESERVATION' }),
      myRequest({
        id: 'sol-2',
        requestDate: '2026-10-10',
        status: 'REJECTED',
        statusLabel: 'Reprovada',
        justification: 'Licença indisponível.',
      }),
    ]);
    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    await page.settle();

    const rows = page.rows();

    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain('LAB3');
    expect(rows[0]).toContain('Laboratório de Informática 3');
    expect(rows[0]).toContain('12/10/2026');
    expect(rows[0]).toContain('Pendente');
    expect(rows[1]).toContain('Reprovada');
    expect(rows[1]).toContain('Licença indisponível.');
    expect(page.button('Abrir').getAttribute('href')).toBe('/sol-1');
  });

  it('should say when the lab of a request is no longer in the catalog', async () => {
    http.expectOne('/api/my-requests').flush([myRequest({ spaceId: 'lab-inativo' })]);
    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    await page.settle();

    expect(page.rows()[0]).toContain('Laboratório indisponível');
  });

  it('should still list the requests when the catalog fails', async () => {
    http.expectOne('/api/my-requests').flush([myRequest()]);
    http
      .expectOne('/api/spaces/catalog')
      .flush(apiErrorBody(500, 'Erro interno.'), { status: 500, statusText: 'Server Error' });
    await page.settle();

    expect(page.rows()[0]).toContain('Pendente');
    expect(page.element.querySelector('app-alert')).toBeNull();
  });

  it('should say when there is no request yet', async () => {
    http.expectOne('/api/my-requests').flush([myRequest({ type: 'RESERVATION' })]);
    http.expectOne('/api/spaces/catalog').flush([]);
    await page.settle();

    expect(page.text).toContain('Você ainda não fez nenhuma solicitação de software.');
  });

  it('should show why the requests could not be loaded', async () => {
    http
      .expectOne('/api/my-requests')
      .flush(apiErrorBody(422, 'Sua conta não tem docente ativo vinculado.'), {
        status: 422,
        statusText: 'Unprocessable Entity',
      });
    http.expectOne('/api/spaces/catalog').flush([]);
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'Sua conta não tem docente ativo vinculado.',
    );
  });
});
