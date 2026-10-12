import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { ConfirmationOptions } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { Confirmation } from '../../../../shared/components/confirmation-dialog/confirmation.service';
import { ProfessorOption } from '../../models/academic';
import { academicCenter, apiErrorBody, pageOf } from '../../testing/academic.fixtures';
import { PageDriver } from '../../../../shared/testing/page-driver';
import { CenterDetailsPage } from './center-details.component';

const MARIA: ProfessorOption = {
  id: 'prof-7',
  fullName: 'Maria Souza',
  registrationNumber: '1001',
  centerName: 'Escola de Engenharias',
};

describe('CenterDetailsPage', () => {
  let http: HttpTestingController;
  let page: PageDriver<CenterDetailsPage>;
  let confirmations: ConfirmationOptions[];
  let confirmAnswer: boolean;

  beforeEach(async () => {
    confirmations = [];
    confirmAnswer = true;

    await TestBed.configureTestingModule({
      imports: [CenterDetailsPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 'ca-1' }) } },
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
    page = new PageDriver(TestBed.createComponent(CenterDetailsPage));
    page.fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
  });

  /** Espera a pausa de digitação que a busca de docentes respeita (300 ms). */
  function searchPause(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 350));
  }

  async function load(center = academicCenter()): Promise<void> {
    http.expectOne('/api/academic-centers/ca-1').flush(center);
    await page.settle();
  }

  /** Escolhe o docente como a lista de sugestões faria. */
  async function choose(professor: ProfessorOption): Promise<void> {
    page.fixture.componentInstance['selectProfessor']({
      option: { value: professor },
    } as MatAutocompleteSelectedEvent);
    await page.settle();
  }

  it('should show the data of the center and link to its institution', async () => {
    await load();

    expect(page.element.querySelector('h1')?.textContent).toContain('Escola de Engenharias');
    expect(page.text).toContain('engenharias@ucsal.br');
    expect(page.text).toContain('(71) 98888-7777');
    expect(page.text).toContain('03/10/2026');
    expect(page.button('UCSAL').getAttribute('href')).toBe('/academic/instituicoes/ies-1');
    expect(page.text).toContain('Nenhum coordenador definido.');
  });

  it('should search professors by the typed name, after a pause', async () => {
    await load();

    await page.type('input[matInput]', 'Mar');
    await searchPause();

    const request = http.expectOne((candidate) => candidate.url === '/api/professors');

    expect(request.request.params.get('name')).toBe('Mar');
    expect(request.request.params.get('centerId')).toBe('ca-1');
    expect(request.request.params.get('status')).toBe('ACTIVE');
    request.flush(pageOf([MARIA]));
  });

  it('should not search with a single letter', async () => {
    await load();

    await page.type('input[matInput]', 'M');
    await searchPause();

    http.expectNone((candidate) => candidate.url === '/api/professors');
  });

  it('should assign the chosen professor as coordinator (RF009)', async () => {
    await load();
    await choose(MARIA);

    expect(page.input('input[matInput]').value).toBe('Maria Souza');

    await page.click('Definir coordenador');

    const request = http.expectOne('/api/academic-centers/ca-1/coordinator');

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ professorId: 'prof-7' });

    request.flush(
      academicCenter({
        currentCoordinator: {
          id: 'c-1',
          professorId: 'prof-7',
          professorName: 'Maria Souza',
          startedAt: '2026-10-12',
          endedAt: null,
        },
        coordinatorHistory: [
          {
            id: 'c-1',
            professorId: 'prof-7',
            professorName: 'Maria Souza',
            startedAt: '2026-10-12',
            endedAt: null,
          },
        ],
      }),
    );
    await page.settle();

    expect(page.text).toContain('Coordenador definido.');
    expect(page.rows()[0]).toContain('Maria Souza');
    expect(page.rows()[0]).toContain('Atual');
    expect(page.input('input[matInput]').value).toBe('');
  });

  it('should ask for a professor from the list before calling the back-end', async () => {
    await load();

    await page.type('input[matInput]', 'Maria');
    await page.click('Definir coordenador');

    http.expectNone('/api/academic-centers/ca-1/coordinator');
    expect(page.errors()).toEqual(['Busque e escolha um docente da lista.']);
  });

  it('should drop the choice when the name is edited afterwards', async () => {
    await load();
    await choose(MARIA);

    await page.type('input[matInput]', 'Maria Sou');
    await page.click('Definir coordenador');

    http.expectNone('/api/academic-centers/ca-1/coordinator');
    expect(page.errors()).toEqual(['Busque e escolha um docente da lista.']);
  });

  it('should show next to the field why the back-end refused the professor', async () => {
    await load();
    await choose(MARIA);
    await page.click('Definir coordenador');

    http
      .expectOne('/api/academic-centers/ca-1/coordinator')
      .flush(apiErrorBody(422, 'O coordenador deve ser um docente deste CA.'), {
        status: 422,
        statusText: 'Unprocessable Entity',
      });
    await page.settle();

    expect(page.errors()).toEqual(['O coordenador deve ser um docente deste CA.']);
  });

  it('should deactivate only after the confirmation (RF011, RNF004)', async () => {
    await load();

    await page.click('Inativar CA');

    expect(confirmations[0].title).toBe('Inativar Escola de Engenharias?');

    const request = http.expectOne('/api/academic-centers/ca-1/deactivate');

    expect(request.request.method).toBe('PATCH');
    request.flush(academicCenter({ status: 'INACTIVE' }));
    await page.settle();

    expect(page.text).toContain('CA inativado.');
    expect(page.text).not.toContain('Inativar CA');
  });

  it('should not deactivate when the person gives up', async () => {
    confirmAnswer = false;
    await load();

    await page.click('Inativar CA');

    http.expectNone('/api/academic-centers/ca-1/deactivate');
  });

  it('should show why the back-end refused to deactivate', async () => {
    await load();

    await page.click('Inativar CA');
    http
      .expectOne('/api/academic-centers/ca-1/deactivate')
      .flush(apiErrorBody(422, 'O CA tem cursos ativos.'), {
        status: 422,
        statusText: 'Unprocessable Entity',
      });
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'O CA tem cursos ativos.',
    );
  });
});
