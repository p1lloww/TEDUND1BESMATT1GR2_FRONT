import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { ConfirmationOptions } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { Confirmation } from '../../../../shared/components/confirmation-dialog/confirmation.service';
import { PageDriver } from '../../../../shared/testing/page-driver';
import {
  apiErrorBody,
  catalogSpace,
  myRequest,
  myReservation,
  reservation,
} from '../../testing/requests.fixtures';
import { ReservationList } from './reservation-list.component';

describe('ReservationList', () => {
  let http: HttpTestingController;
  let page: PageDriver<ReservationList>;
  let confirmations: ConfirmationOptions[];
  let confirmAnswer: boolean;

  beforeEach(async () => {
    confirmations = [];
    confirmAnswer = true;
    await TestBed.configureTestingModule({
      imports: [ReservationList],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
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
    page = new PageDriver(TestBed.createComponent(ReservationList));
    page.fixture.detectChanges();
  });

  afterEach(() => http.verify());

  async function load(requests = [myReservation()]): Promise<void> {
    http.expectOne('/api/my-requests').flush(requests);
    http.expectOne('/api/spaces/catalog').flush([catalogSpace()]);
    await page.settle();
  }

  it('should show status, justification and period of the user reservations (RF042)', async () => {
    await load([
      myReservation({
        status: 'REJECTED',
        statusLabel: 'Reprovada',
        justification: 'Horário já reservado.',
      }),
    ]);

    expect(page.text).toContain('LAB3');
    expect(page.text).toContain('20/10/2026');
    expect(page.text).toContain('08:00–10:00');
    expect(page.text).toContain('Reprovada');
    expect(page.text).toContain('Horário já reservado.');
  });

  it('should cancel a pending reservation only after confirmation (RF041)', async () => {
    await load();

    await page.click('Cancelar');

    expect(confirmations[0].title).toBe('Cancelar a reserva?');
    const request = http.expectOne('/api/reservations/res-1/cancel');
    expect(request.request.method).toBe('PATCH');
    request.flush(reservation({ status: 'CANCELED', statusLabel: 'Cancelada' }));
    await page.settle();

    expect(page.text).toContain('Reserva cancelada.');
    expect(page.text).toContain('Cancelada');
    expect(page.text).not.toContain('Editar');
  });

  it('should confirm release of an approved reservation (RF043)', async () => {
    await load([myReservation({ status: 'APPROVED', statusLabel: 'Aprovada' })]);

    await page.click('Confirmar liberação');

    expect(confirmations[0].title).toBe('Confirmar a liberação?');
    const request = http.expectOne('/api/reservations/res-1/release');
    expect(request.request.method).toBe('PATCH');
    request.flush(reservation({ status: 'FINISHED', statusLabel: 'Finalizada' }));
    await page.settle();

    expect(page.text).toContain('Liberação confirmada. A reserva foi finalizada.');
    expect(page.text).toContain('Finalizada');
    expect(page.text).not.toContain('Confirmar liberação');
  });

  it('should name the reservation in the label of each action', async () => {
    await load([
      myReservation(),
      myReservation({ id: 'res-2', status: 'APPROVED', statusLabel: 'Aprovada' }),
    ]);

    expect(page.button('Editar').getAttribute('aria-label')).toBe('Editar a reserva de 20/10/2026');
    expect(page.button('Cancelar').getAttribute('aria-label')).toBe(
      'Cancelar a reserva de 20/10/2026',
    );
    expect(page.button('Confirmar liberação').getAttribute('aria-label')).toBe(
      'Confirmar a liberação da reserva de 20/10/2026',
    );
  });

  it('should offer no action after the reservation is rejected, canceled or finished (RN022)', async () => {
    await load([
      myReservation({ status: 'REJECTED', statusLabel: 'Reprovada' }),
      myReservation({ id: 'res-2', status: 'CANCELED', statusLabel: 'Cancelada' }),
      myReservation({ id: 'res-3', status: 'FINISHED', statusLabel: 'Finalizada' }),
    ]);

    expect(page.rows()).toHaveLength(3);
    expect(page.text).not.toContain('Editar');
    expect(page.text).not.toContain('Confirmar liberação');
  });

  it('should say when the space of a reservation is no longer in the catalog', async () => {
    await load([myReservation({ spaceId: 'inativado' })]);

    expect(page.rows()[0]).toContain('Espaço indisponível');
  });

  it('should still list the reservations when the catalog fails', async () => {
    http.expectOne('/api/my-requests').flush([myReservation()]);
    http
      .expectOne('/api/spaces/catalog')
      .flush(apiErrorBody(500, 'Erro interno.'), { status: 500, statusText: 'Server Error' });
    await page.settle();

    expect(page.rows()[0]).toContain('Pendente');
    expect(page.element.querySelector('app-alert')).toBeNull();
  });

  it('should say when there is no reservation yet', async () => {
    http.expectOne('/api/my-requests').flush([myRequest()]);
    http.expectOne('/api/spaces/catalog').flush([]);
    await page.settle();

    expect(page.text).toContain('Você ainda não fez nenhuma solicitação de reserva.');
  });

  it('should show why the reservations could not be loaded', async () => {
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

  it('should not cancel when the person gives up', async () => {
    confirmAnswer = false;
    await load();

    await page.click('Cancelar');

    http.expectNone('/api/reservations/res-1/cancel');
    expect(page.rows()[0]).toContain('Pendente');
  });

  it('should show why the back-end refused to cancel', async () => {
    await load();

    await page.click('Cancelar');
    http.expectOne('/api/reservations/res-1/cancel').flush(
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
    expect(page.rows()[0]).toContain('Pendente');
  });

  it('should show why the back-end refused to confirm the release', async () => {
    await load([myReservation({ status: 'APPROVED', statusLabel: 'Aprovada' })]);

    await page.click('Confirmar liberação');
    http
      .expectOne('/api/reservations/res-1/release')
      .flush(apiErrorBody(422, 'Só uma reserva Aprovada pode ter a liberação confirmada.'), {
        status: 422,
        statusText: 'Unprocessable Entity',
      });
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'Só uma reserva Aprovada pode ter a liberação confirmada.',
    );
    expect(page.rows()[0]).toContain('Aprovada');
  });
});
