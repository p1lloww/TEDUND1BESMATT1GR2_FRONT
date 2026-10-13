import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { ConfirmationOptions } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { Confirmation } from '../../../../shared/components/confirmation-dialog/confirmation.service';
import { PageDriver } from '../../../../shared/testing/page-driver';
import { catalogSpace, myReservation, reservation } from '../../testing/requests.fixtures';
import { ReservationList } from './reservation-list.component';

describe('ReservationList', () => {
  let http: HttpTestingController;
  let page: PageDriver<ReservationList>;
  let confirmations: ConfirmationOptions[];

  beforeEach(async () => {
    confirmations = [];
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
              return of(true);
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
});
