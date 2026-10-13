import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { MyReservation } from '../models/reservation';
import { catalogSpace, myRequest, myReservation, reservation } from '../testing/requests.fixtures';
import { Reservations } from './reservations.service';

const DATA = {
  spaceId: 'lab-1',
  usageDate: '2026-10-20',
  startTime: '08:00',
  endTime: '10:00',
};

describe('Reservations', () => {
  let service: Reservations;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Reservations);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should keep only reservation requests in my requests (RF042)', () => {
    let mine: MyReservation[] = [];
    service.mine().subscribe((requests) => (mine = requests));

    http.expectOne('/api/my-requests').flush([myReservation(), myRequest()]);

    expect(mine.map((request) => request.id)).toEqual(['res-1']);
  });

  it('should read active spaces of the user institution', () => {
    service.spaces().subscribe();

    const request = http.expectOne('/api/spaces/catalog');
    expect(request.request.method).toBe('GET');
    request.flush([catalogSpace()]);
  });

  it('should create a reservation (RF039)', () => {
    service.create(DATA).subscribe();

    const request = http.expectOne('/api/reservations');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(DATA);
    request.flush(reservation());
  });

  it('should update a reservation (RF040)', () => {
    service.update('res-1', DATA).subscribe();

    const request = http.expectOne('/api/reservations/res-1');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(DATA);
    request.flush(reservation());
  });

  it('should cancel a reservation (RF041)', () => {
    service.cancel('res-1').subscribe();

    const request = http.expectOne('/api/reservations/res-1/cancel');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toBeNull();
    request.flush(reservation({ status: 'CANCELED', statusLabel: 'Cancelada' }));
  });

  it('should confirm release of an approved reservation (RF043)', () => {
    service.confirmRelease('res-1').subscribe();

    const request = http.expectOne('/api/reservations/res-1/release');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toBeNull();
    request.flush(reservation({ status: 'FINISHED', statusLabel: 'Finalizada' }));
  });
});
