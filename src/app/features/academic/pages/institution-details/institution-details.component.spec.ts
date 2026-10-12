import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, of } from 'rxjs';

import { ConfirmationOptions } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { Confirmation } from '../../../../shared/components/confirmation-dialog/confirmation.service';
import { PromptOptions } from '../../../../shared/components/prompt-dialog/prompt-dialog.component';
import { Prompt } from '../../../../shared/components/prompt-dialog/prompt.service';
import { apiErrorBody, institutionDetails } from '../../testing/academic.fixtures';
import { PageDriver } from '../../../../shared/testing/page-driver';
import { InstitutionDetailsPage } from './institution-details.component';

describe('InstitutionDetailsPage', () => {
  let http: HttpTestingController;
  let page: PageDriver<InstitutionDetailsPage>;
  let confirmations: ConfirmationOptions[];
  let confirmAnswer: boolean;
  let prompts: PromptOptions<unknown>[];
  /** O que a pessoa digita no diálogo; null quando ela desiste. */
  let promptAnswer: string | null;

  beforeEach(async () => {
    confirmations = [];
    confirmAnswer = true;
    prompts = [];
    promptAnswer = 'Ana Ribeiro';

    await TestBed.configureTestingModule({
      imports: [InstitutionDetailsPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 'ies-1' }) } },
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
        {
          provide: Prompt,
          useValue: {
            ask: (options: PromptOptions<unknown>): Observable<unknown> => {
              prompts.push(options);
              return promptAnswer === null ? of(undefined) : options.submit(promptAnswer);
            },
          },
        },
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    page = new PageDriver(TestBed.createComponent(InstitutionDetailsPage));
    page.fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
  });

  async function load(institution = institutionDetails()): Promise<void> {
    http.expectOne('/api/institutions/ies-1').flush(institution);
    await page.settle();
  }

  it('should show the data, the rector and the pro-rectorates', async () => {
    await load();

    expect(page.element.querySelector('h1')?.textContent).toContain('UCSAL');
    expect(page.text).toContain('contato@ucsal.br');
    expect(page.text).toContain('(71) 3203-8800');
    expect(page.text).toContain('01/10/2026');

    const rows = page.rows();

    expect(rows[0]).toContain('Maria Souza');
    expect(rows[0]).toContain('Atual');
    expect(rows[1]).toContain('Pró-Reitoria de Graduação');
    expect(rows[1]).toContain('João Santana');
    expect(rows[1]).toContain('desde 02/10/2026');
  });

  it('should deactivate only after the confirmation (RF008, RNF004)', async () => {
    await load();

    await page.click('Inativar IES');

    expect(confirmations[0].title).toBe('Inativar a UCSAL?');
    expect(confirmations[0].confirmLabel).toBe('Inativar IES');

    const request = http.expectOne('/api/institutions/ies-1/deactivate');

    expect(request.request.method).toBe('PATCH');
    request.flush(institutionDetails({ status: 'INACTIVE' }));
    await page.settle();

    expect(page.text).toContain('IES inativada.');
    expect(page.text).toContain('Inativo');
    expect(page.element.textContent).not.toContain('Inativar IES');
  });

  it('should not deactivate when the person gives up', async () => {
    confirmAnswer = false;
    await load();

    await page.click('Inativar IES');

    http.expectNone('/api/institutions/ies-1/deactivate');
  });

  it('should show why the back-end refused to deactivate', async () => {
    await load();

    await page.click('Inativar IES');
    http
      .expectOne('/api/institutions/ies-1/deactivate')
      .flush(apiErrorBody(422, 'A IES tem CAs ativos (Escola de Engenharias).'), {
        status: 422,
        statusText: 'Unprocessable Entity',
      });
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'A IES tem CAs ativos (Escola de Engenharias).',
    );
    expect(page.text).toContain('Inativar IES');
  });

  it('should register a new rector and warn that the current one goes to the history (RF005)', async () => {
    await load();

    await page.click('Registrar novo reitor');

    expect(prompts[0].message).toBe('Maria Souza passa para o histórico de reitores.');
    expect(prompts[0].field).toBe('name');

    const request = http.expectOne('/api/institutions/ies-1/rector');

    expect(request.request.body).toEqual({ name: 'Ana Ribeiro' });
    request.flush(
      institutionDetails({
        currentRector: { id: 'r-2', name: 'Ana Ribeiro', startedAt: '2026-10-12', endedAt: null },
        rectorHistory: [
          { id: 'r-2', name: 'Ana Ribeiro', startedAt: '2026-10-12', endedAt: null },
          { id: 'r-1', name: 'Maria Souza', startedAt: '2026-10-01', endedAt: '2026-10-12' },
        ],
      }),
    );
    await page.settle();

    expect(page.text).toContain('Reitor registrado.');
    expect(page.rows()[0]).toContain('Ana Ribeiro');
    expect(page.rows()[1]).toContain('12/10/2026');
  });

  it('should offer to register the first rector when there is none', async () => {
    await load(institutionDetails({ currentRector: null, rectorHistory: [] }));

    expect(page.text).toContain('Nenhum reitor registrado.');

    promptAnswer = null;
    await page.click('Registrar reitor');

    expect(prompts[0].title).toBe('Registrar reitor');
    expect(prompts[0].message).toBeUndefined();
    http.expectNone('/api/institutions/ies-1/rector');
  });

  it('should add a pro-rectorate and clear the form (RF006)', async () => {
    await load(institutionDetails({ proRectorates: [] }));

    expect(page.text).toContain('Nenhuma pró-reitoria cadastrada.');

    await page.type('input[formControlName="name"]', ' Pró-Reitoria de Pesquisa ');
    await page.type('input[formControlName="proRectorName"]', 'Carlos Lima');
    await page.click('Cadastrar pró-reitoria');

    const request = http.expectOne('/api/institutions/ies-1/pro-rectorates');

    expect(request.request.body).toEqual({
      name: 'Pró-Reitoria de Pesquisa',
      proRectorName: 'Carlos Lima',
    });
    request.flush(institutionDetails());
    await page.settle();

    expect(page.text).toContain('Pró-reitoria cadastrada.');
    expect(page.input('input[formControlName="name"]').value).toBe('');
    expect(page.errors()).toEqual([]);
  });

  it('should show the back-end validation of the pro-rectorate next to the field', async () => {
    await load();

    await page.type('input[formControlName="name"]', 'Pró-Reitoria de Graduação');
    await page.type('input[formControlName="proRectorName"]', 'Carlos Lima');
    await page.click('Cadastrar pró-reitoria');

    http
      .expectOne('/api/institutions/ies-1/pro-rectorates')
      .flush(
        apiErrorBody(409, 'Já existe uma pró-reitoria com este nome.', [
          { field: 'name', message: 'Já existe uma pró-reitoria com este nome.' },
        ]),
        { status: 409, statusText: 'Conflict' },
      );
    await page.settle();

    expect(page.errors()).toEqual(['Já existe uma pró-reitoria com este nome.']);
  });

  it('should not send an incomplete pro-rectorate', async () => {
    await load();

    await page.click('Cadastrar pró-reitoria');

    http.expectNone('/api/institutions/ies-1/pro-rectorates');
    expect(page.errors()).toEqual([
      'Informe o nome da pró-reitoria.',
      'Informe o nome do pró-reitor.',
    ]);
  });

  it('should rename a pro-rectorate starting from its current name (RF007)', async () => {
    promptAnswer = 'Pró-Reitoria de Ensino';
    await load();

    await page.click('Renomear');

    expect(prompts[0].initialValue).toBe('Pró-Reitoria de Graduação');

    const request = http.expectOne('/api/institutions/ies-1/pro-rectorates/pr-1');

    expect(request.request.body).toEqual({ name: 'Pró-Reitoria de Ensino' });
    request.flush(institutionDetails());
    await page.settle();

    expect(page.text).toContain('Pró-reitoria renomeada.');
  });

  it('should appoint a pro-rector (RF007)', async () => {
    await load();

    await page.click('Nomear pró-reitor');

    expect(prompts[0].message).toBe('João Santana passa para o histórico da pró-reitoria.');

    const request = http.expectOne('/api/institutions/ies-1/pro-rectorates/pr-1/pro-rector');

    expect(request.request.body).toEqual({ name: 'Ana Ribeiro' });
    request.flush(institutionDetails());
  });

  it('should deactivate a pro-rectorate after the confirmation (RF007, RNF004)', async () => {
    await load();

    await page.click('Inativar');

    expect(confirmations[0].title).toBe('Inativar a Pró-Reitoria de Graduação?');

    const request = http.expectOne('/api/institutions/ies-1/pro-rectorates/pr-1/deactivate');

    expect(request.request.method).toBe('PATCH');
    request.flush(institutionDetails());
    await page.settle();

    expect(page.text).toContain('Pró-reitoria inativada.');
  });

  it('should say when the institution cannot be loaded', async () => {
    http
      .expectOne('/api/institutions/ies-1')
      .flush(apiErrorBody(404, 'IES não encontrada.'), { status: 404, statusText: 'Not Found' });
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain('IES não encontrada.');
  });
});
