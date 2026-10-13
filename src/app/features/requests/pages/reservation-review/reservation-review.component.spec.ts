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
import { Reservation } from '../../models/reservation';
import { apiErrorBody, reservation } from '../../testing/requests.fixtures';
import { CONFLICT, pageOf, UNPROCESSABLE } from '../../testing/review.fixtures';
import { ReservationReview } from './reservation-review.component';

const PENDING = '/api/reservations/pending?page=0&size=20';

describe('ReservationReview', () => {
  let http: HttpTestingController;
  let page: PageDriver<ReservationReview>;
  let confirmations: ConfirmationOptions[];
  let confirmAnswer: boolean;
  let prompts: PromptOptions<unknown>[];
  /** A justificativa que a pessoa digita; null quando ela desiste no diálogo. */
  let typedJustification: string | null;

  beforeEach(async () => {
    confirmations = [];
    confirmAnswer = true;
    prompts = [];
    typedJustification = 'Espaço em manutenção.';

    await TestBed.configureTestingModule({
      imports: [ReservationReview],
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
    page = new PageDriver(TestBed.createComponent(ReservationReview));
    page.fixture.detectChanges();
  });

  afterEach(() => http.verify());

  /** Linhas de solicitação; a linha "nenhuma solicitação" da tabela vazia não conta. */
  function dataRows(): number {
    return page.element.querySelectorAll('tr[mat-row]').length;
  }

  async function load(requests: Reservation[] = [reservation()]): Promise<void> {
    http.expectOne(PENDING).flush(pageOf(requests));
    http.expectOne('/api/spaces').flush([space({ id: 'lab-1' })]);
    await page.settle();
  }

  it('should list requester, space and period of the pending reservations (RF030)', async () => {
    await load();

    expect(dataRows()).toBe(1);
    expect(page.rows()[0]).toContain('Maria Souza');
    expect(page.rows()[0]).toContain('Escola de Engenharias');
    expect(page.rows()[0]).toContain('LAB3');
    expect(page.rows()[0]).toContain('20/10/2026');
    expect(page.rows()[0]).toContain('08:00–10:00');
  });

  it('should say when nothing is waiting for review', async () => {
    await load([]);

    expect(page.text).toContain('Nenhuma reserva aguardando análise.');
  });

  it('should still list the reservations when the spaces fail', async () => {
    http.expectOne(PENDING).flush(pageOf([reservation()]));
    http
      .expectOne('/api/spaces')
      .flush(apiErrorBody(500, 'Erro interno.'), { status: 500, statusText: 'Server Error' });
    await page.settle();

    expect(page.rows()[0]).toContain('Espaço indisponível');
    expect(page.element.querySelector('app-alert')).toBeNull();
  });

  it('should show why the pending reservations could not be loaded', async () => {
    http
      .expectOne(PENDING)
      .flush(apiErrorBody(422, 'Sua conta não tem centro acadêmico ativo.'), UNPROCESSABLE);
    http.expectOne('/api/spaces').flush([]);
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'Sua conta não tem centro acadêmico ativo.',
    );
  });

  it('should approve only after confirmation and read the list again (RF031)', async () => {
    await load();

    await page.click('Aprovar');

    expect(confirmations[0].title).toBe('Aprovar a reserva?');
    const request = http.expectOne('/api/reservations/res-1/approve');
    expect(request.request.method).toBe('PATCH');
    request.flush(reservation({ status: 'APPROVED', statusLabel: 'Aprovada' }));
    http.expectOne(PENDING).flush(pageOf([]));
    await page.settle();

    expect(page.text).toContain('Reserva aprovada.');
    expect(dataRows()).toBe(0);
  });

  it('should not approve when the person gives up', async () => {
    confirmAnswer = false;
    await load();

    await page.click('Aprovar');

    http.expectNone('/api/reservations/res-1/approve');
    expect(dataRows()).toBe(1);
  });

  it('should explain the time conflict and keep the request pending in the list (RN019)', async () => {
    await load();

    await page.click('Aprovar');
    http
      .expectOne('/api/reservations/res-1/approve')
      .flush(
        apiErrorBody(
          409,
          'O espaço já tem reserva aprovada que se sobrepõe a este horário: 09:00 às 11:00.',
        ),
        CONFLICT,
      );
    await page.settle();

    const alert = page.element.querySelector('app-alert')?.textContent ?? '';
    expect(alert).toContain(
      'O espaço já tem reserva aprovada que se sobrepõe a este horário: 09:00 às 11:00.',
    );
    expect(alert).toContain('A solicitação continua pendente');
    expect(dataRows()).toBe(1);
    expect(page.text).not.toContain('Reserva aprovada.');
  });

  it('should read the list again when the back-end refuses for another reason', async () => {
    await load();

    await page.click('Aprovar');
    http
      .expectOne('/api/reservations/res-1/approve')
      .flush(
        apiErrorBody(
          422,
          'Só é possível aprovar uma solicitação Pendente. Status atual: Cancelada.',
        ),
        UNPROCESSABLE,
      );
    http.expectOne(PENDING).flush(pageOf([]));
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'Só é possível aprovar uma solicitação Pendente. Status atual: Cancelada.',
    );
    expect(dataRows()).toBe(0);
  });

  it('should reject with a required justification of up to 500 characters (RF032, RN021)', async () => {
    await load();

    await page.click('Reprovar');

    expect(prompts[0]).toMatchObject({
      title: 'Reprovar a reserva?',
      field: 'justification',
      requiredMessage: 'Informe a justificativa da reprovação.',
      maxLength: 500,
      multiline: true,
      tone: 'danger',
    });
    const request = http.expectOne('/api/reservations/res-1/reject');
    expect(request.request.body).toEqual({ justification: 'Espaço em manutenção.' });
    request.flush(reservation({ status: 'REJECTED', statusLabel: 'Reprovada' }));
    http.expectOne(PENDING).flush(pageOf([]));
    await page.settle();

    expect(page.text).toContain('Reserva reprovada.');
    expect(dataRows()).toBe(0);
  });

  it('should not reject when the person gives up on the justification', async () => {
    typedJustification = null;
    await load();

    await page.click('Reprovar');

    http.expectNone('/api/reservations/res-1/reject');
    expect(dataRows()).toBe(1);
  });

  it('should go back one page after the last request of a page is reviewed', async () => {
    http.expectOne(PENDING).flush(pageOf([reservation()], 0, 21));
    http.expectOne('/api/spaces').flush([space({ id: 'lab-1' })]);
    await page.settle();
    page.element.querySelector<HTMLButtonElement>('.mat-mdc-paginator-navigation-next')?.click();
    http
      .expectOne('/api/reservations/pending?page=1&size=20')
      .flush(pageOf([reservation({ id: 'res-21' })], 1, 21));
    await page.settle();

    await page.click('Aprovar');
    http
      .expectOne('/api/reservations/res-21/approve')
      .flush(reservation({ id: 'res-21', status: 'APPROVED', statusLabel: 'Aprovada' }));

    http.expectOne(PENDING).flush(pageOf([reservation()], 0, 20));
    await page.settle();
    expect(dataRows()).toBe(1);
  });

  it('should name the requester in the label of each action', async () => {
    await load();

    expect(page.button('Aprovar').getAttribute('aria-label')).toBe(
      'Aprovar a reserva de Maria Souza',
    );
    expect(page.button('Reprovar').getAttribute('aria-label')).toBe(
      'Reprovar a reserva de Maria Souza',
    );
  });
});
