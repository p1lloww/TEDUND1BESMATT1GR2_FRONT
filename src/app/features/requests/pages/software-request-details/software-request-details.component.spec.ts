import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { ConfirmationOptions } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { Confirmation } from '../../../../shared/components/confirmation-dialog/confirmation.service';
import { PageDriver } from '../../../../shared/testing/page-driver';
import {
  apiErrorBody,
  catalogSpace,
  myRequest,
  softwareRequest,
} from '../../testing/requests.fixtures';
import { SoftwareRequestDetailsPage } from './software-request-details.component';

describe('SoftwareRequestDetailsPage', () => {
  let http: HttpTestingController;
  let page: PageDriver<SoftwareRequestDetailsPage>;
  let confirmations: ConfirmationOptions[];
  let confirmAnswer: boolean;

  beforeEach(async () => {
    confirmations = [];
    confirmAnswer = true;

    await TestBed.configureTestingModule({
      imports: [SoftwareRequestDetailsPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 'sol-1' }) } },
        },
        {
          provide: Confirmation,
          useValue: {
            confirm: (options: ConfirmationOptions) => {
              confirmations.push(options);
              return of(confirmAnswer);
            },
          },
        },
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    page = new PageDriver(TestBed.createComponent(SoftwareRequestDetailsPage));
    page.fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
  });

  async function load(request = softwareRequest(), spaces = [catalogSpace()]): Promise<void> {
    http.expectOne('/api/software-requests/sol-1').flush(request);
    http.expectOne('/api/spaces/catalog').flush(spaces);
    await page.settle();
  }

  it('should show the request with its lab and items', async () => {
    await load();

    expect(page.text).toContain('Feita em 12/10/2026');
    expect(page.text).toContain('Pendente');
    expect(page.text).toContain('LAB3 · Laboratório de Informática 3');
    expect(page.text).toContain('Maria Souza');

    const row = page.rows()[0];

    expect(row).toContain('IntelliJ IDEA');
    expect(row).toContain('Proprietário');
    expect(row).toContain('Aulas de programação em Java.');
    expect(page.element.querySelector('td a')?.getAttribute('href')).toBe(
      'https://www.jetbrains.com/idea/download',
    );
  });

  it('should say when the lab is no longer in the catalog', async () => {
    await load(softwareRequest(), []);

    expect(page.text).toContain('Laboratório indisponível');
  });

  it('should offer to edit and cancel only while pending (RN022)', async () => {
    await load(softwareRequest({ status: 'APPROVED', statusLabel: 'Aprovada' }));

    expect(page.text).toContain('Aprovada');
    expect(page.text).not.toContain('Editar');
    expect(page.text).not.toContain('Cancelar solicitação');
  });

  it('should show the justification of a rejected request', async () => {
    http
      .expectOne('/api/software-requests/sol-1')
      .flush(softwareRequest({ status: 'REJECTED', statusLabel: 'Reprovada' }));
    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    http
      .expectOne('/api/my-requests')
      .flush([
        myRequest({ id: 'sol-0', justification: 'Outra.' }),
        myRequest({ status: 'REJECTED', justification: 'Licença indisponível.' }),
      ]);
    await page.settle();

    expect(page.text).toContain('Justificativa da reprovação');
    expect(page.text).toContain('Licença indisponível.');
    expect(page.text).not.toContain('Outra.');
  });

  it('should cancel only after the confirmation (RF046, RNF004)', async () => {
    await load();

    await page.click('Cancelar solicitação');

    expect(confirmations[0].title).toBe('Cancelar a solicitação?');

    const request = http.expectOne('/api/software-requests/sol-1/cancel');

    expect(request.request.method).toBe('PATCH');
    request.flush(softwareRequest({ status: 'CANCELED', statusLabel: 'Cancelada' }));
    await page.settle();

    expect(page.text).toContain('Solicitação cancelada.');
    expect(page.text).toContain('Cancelada');
    expect(page.text).not.toContain('Cancelar solicitação');
    expect(page.text).not.toContain('Editar');
  });

  it('should not cancel when the person gives up', async () => {
    confirmAnswer = false;
    await load();

    await page.click('Cancelar solicitação');

    http.expectNone('/api/software-requests/sol-1/cancel');
  });

  it('should show why the back-end refused to cancel', async () => {
    await load();

    await page.click('Cancelar solicitação');
    http.expectOne('/api/software-requests/sol-1/cancel').flush(
      apiErrorBody(422, 'Só é possível editar ou cancelar uma solicitação Pendente.', [
        {
          field: 'status',
          message: 'Só é possível editar ou cancelar uma solicitação Pendente.',
        },
      ]),
      { status: 422, statusText: 'Unprocessable Entity' },
    );
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'Só é possível editar ou cancelar uma solicitação Pendente.',
    );
  });

  it('should show that the request was not found (other author or unknown id)', async () => {
    http
      .expectOne('/api/software-requests/sol-1')
      .flush(apiErrorBody(404, 'Solicitação de software não encontrada.'), {
        status: 404,
        statusText: 'Not Found',
      });
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'Solicitação de software não encontrada.',
    );
  });
});
