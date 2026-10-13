import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Observable, of } from 'rxjs';

import { ConfirmationOptions } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { Confirmation } from '../../../../shared/components/confirmation-dialog/confirmation.service';
import { PromptOptions } from '../../../../shared/components/prompt-dialog/prompt-dialog.component';
import { Prompt } from '../../../../shared/components/prompt-dialog/prompt.service';
import { PageDriver } from '../../../../shared/testing/page-driver';
import { space } from '../../../spaces/testing/spaces.fixtures';
import { SoftwareRequest } from '../../models/software-request';
import { apiErrorBody, softwareRequest } from '../../testing/requests.fixtures';
import { pageOf, UNPROCESSABLE } from '../../testing/review.fixtures';
import { SoftwareReview } from './software-review.component';

const PENDING = '/api/software-requests/pending?page=0&size=20';
const APPROVED = '/api/software-requests/approved?page=0&size=20';

function approvedRequest(): SoftwareRequest {
  return softwareRequest({ id: 'sol-2', status: 'APPROVED', statusLabel: 'Aprovada' });
}

describe('SoftwareReview', () => {
  let http: HttpTestingController;
  let page: PageDriver<SoftwareReview>;
  let confirmations: ConfirmationOptions[];
  let confirmAnswer: boolean;
  let prompts: PromptOptions<unknown>[];
  /** A justificativa que a pessoa digita; null quando ela desiste no diálogo. */
  let typedJustification: string | null;

  beforeEach(async () => {
    confirmations = [];
    confirmAnswer = true;
    prompts = [];
    typedJustification = 'Sem licença disponível.';

    await TestBed.configureTestingModule({
      imports: [SoftwareReview],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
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
            // Como o diálogo real: grava com o valor digitado e emite o que a gravação devolveu.
            ask: (options: PromptOptions<unknown>): Observable<unknown> => {
              prompts.push(options);
              return typedJustification === null
                ? of(undefined)
                : options.submit(typedJustification);
            },
          },
        },
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    page = new PageDriver(TestBed.createComponent(SoftwareReview));
    page.fixture.detectChanges();
  });

  afterEach(() => http.verify());

  /** Linhas de solicitação; a linha "nenhuma solicitação" da tabela vazia não conta. */
  function dataRows(): number {
    return page.element.querySelectorAll('tr[mat-row]').length;
  }

  async function load(
    pending: SoftwareRequest[] = [softwareRequest()],
    approved: SoftwareRequest[] = [],
  ): Promise<void> {
    http.expectOne(PENDING).flush(pageOf(pending));
    http.expectOne(APPROVED).flush(pageOf(approved));
    http.expectOne('/api/spaces').flush([space({ id: 'lab-1' })]);
    await page.settle();
  }

  it('should list the pending requests with requester, laboratory and items (RF033)', async () => {
    await load();

    expect(dataRows()).toBe(1);
    expect(page.rows()[0]).toContain('Maria Souza');
    expect(page.rows()[0]).toContain('LAB3');
    expect(page.rows()[0]).toContain('12/10/2026');
    expect(page.rows()[0]).toContain('IntelliJ IDEA (Proprietário)');
    expect(page.rows()[0]).toContain('Aulas de programação em Java.');
    expect(page.element.querySelector('.software-items a')?.getAttribute('href')).toBe(
      'https://www.jetbrains.com/idea/download',
    );
  });

  it('should say when nothing is waiting for review or installation', async () => {
    await load([], []);

    expect(page.text).toContain('Nenhuma solicitação aguardando análise.');
    expect(page.text).toContain('Nenhuma solicitação aguardando instalação.');
  });

  it('should show why each list could not be loaded', async () => {
    http
      .expectOne(PENDING)
      .flush(apiErrorBody(422, 'Sua conta não tem centro acadêmico ativo.'), UNPROCESSABLE);
    http.expectOne(APPROVED).flush(pageOf([approvedRequest()]));
    http.expectOne('/api/spaces').flush([]);
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'Sua conta não tem centro acadêmico ativo.',
    );
    expect(dataRows()).toBe(1);
    expect(page.text).toContain('Laboratório indisponível');
  });

  it('should approve only after confirmation and move the request to the installation list (RF034)', async () => {
    await load();

    await page.click('Aprovar');

    expect(confirmations[0].title).toBe('Aprovar a solicitação?');
    const request = http.expectOne('/api/software-requests/sol-1/approve');
    expect(request.request.method).toBe('PATCH');
    request.flush(softwareRequest({ status: 'APPROVED', statusLabel: 'Aprovada' }));
    http.expectOne(PENDING).flush(pageOf([]));
    http
      .expectOne(APPROVED)
      .flush(pageOf([softwareRequest({ status: 'APPROVED', statusLabel: 'Aprovada' })]));
    await page.settle();

    expect(page.text).toContain('Solicitação aprovada. Ela agora aguarda a instalação.');
    expect(dataRows()).toBe(1);
    expect(page.button('Concluir instalação')).toBeTruthy();
    expect(page.text).not.toContain('Reprovar');
  });

  it('should not approve when the person gives up', async () => {
    confirmAnswer = false;
    await load();

    await page.click('Aprovar');

    http.expectNone('/api/software-requests/sol-1/approve');
    expect(dataRows()).toBe(1);
  });

  it('should reject with a required justification of up to 500 characters (RF035, RN021)', async () => {
    await load();

    await page.click('Reprovar');

    expect(prompts[0]).toMatchObject({
      title: 'Reprovar a solicitação?',
      field: 'justification',
      requiredMessage: 'Informe a justificativa da reprovação.',
      maxLength: 500,
      multiline: true,
      tone: 'danger',
    });
    const request = http.expectOne('/api/software-requests/sol-1/reject');
    expect(request.request.body).toEqual({ justification: 'Sem licença disponível.' });
    request.flush(softwareRequest({ status: 'REJECTED', statusLabel: 'Reprovada' }));
    http.expectOne(PENDING).flush(pageOf([]));
    await page.settle();

    expect(page.text).toContain('Solicitação reprovada.');
    expect(page.text).toContain('Nenhuma solicitação aguardando análise.');
  });

  it('should not reject when the person gives up on the justification', async () => {
    typedJustification = null;
    await load();

    await page.click('Reprovar');

    http.expectNone('/api/software-requests/sol-1/reject');
    expect(dataRows()).toBe(1);
  });

  it('should conclude the installation of an approved request after confirmation (RF036)', async () => {
    await load([], [approvedRequest()]);

    await page.click('Concluir instalação');

    expect(confirmations[0].title).toBe('Concluir a instalação?');
    expect(confirmations[0].message).toContain('softwares instalados do laboratório');
    const request = http.expectOne('/api/software-requests/sol-2/install');
    expect(request.request.method).toBe('PATCH');
    request.flush(softwareRequest({ id: 'sol-2', status: 'INSTALLED', statusLabel: 'Instalada' }));
    http.expectOne(APPROVED).flush(pageOf([]));
    await page.settle();

    expect(page.text).toContain(
      'Instalação concluída. Os softwares foram incluídos no inventário do laboratório.',
    );
    expect(page.text).toContain('Nenhuma solicitação aguardando instalação.');
  });

  it('should not conclude the installation when the person gives up', async () => {
    confirmAnswer = false;
    await load([], [approvedRequest()]);

    await page.click('Concluir instalação');

    http.expectNone('/api/software-requests/sol-2/install');
    expect(dataRows()).toBe(1);
  });

  it('should show why the back-end refused and read both lists again', async () => {
    await load([], [approvedRequest()]);

    await page.click('Concluir instalação');
    http
      .expectOne('/api/software-requests/sol-2/install')
      .flush(
        apiErrorBody(422, 'Só uma solicitação Aprovada pode ser marcada como Instalada.'),
        UNPROCESSABLE,
      );
    http.expectOne(PENDING).flush(pageOf([]));
    http.expectOne(APPROVED).flush(pageOf([]));
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'Só uma solicitação Aprovada pode ser marcada como Instalada.',
    );
    expect(dataRows()).toBe(0);
  });

  it('should name the requester in the label of each action', async () => {
    await load([softwareRequest()], [approvedRequest()]);

    expect(page.button('Aprovar').getAttribute('aria-label')).toBe(
      'Aprovar a solicitação de Maria Souza',
    );
    expect(page.button('Reprovar').getAttribute('aria-label')).toBe(
      'Reprovar a solicitação de Maria Souza',
    );
    expect(page.button('Concluir instalação').getAttribute('aria-label')).toBe(
      'Concluir a instalação da solicitação de Maria Souza',
    );
  });
});
