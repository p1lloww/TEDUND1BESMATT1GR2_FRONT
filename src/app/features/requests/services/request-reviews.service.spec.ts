import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { reservation, softwareRequest } from '../testing/requests.fixtures';
import { pageOf } from '../testing/review.fixtures';
import { RequestReviews } from './request-reviews.service';

describe('RequestReviews', () => {
  let service: RequestReviews;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(RequestReviews);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should read one page of the pending reservations (RF030)', () => {
    service.pendingReservations(1, 10).subscribe();

    const request = http.expectOne('/api/reservations/pending?page=1&size=10');

    expect(request.request.method).toBe('GET');
    request.flush(pageOf([reservation()]));
  });

  it('should approve a reservation without a body (RF031)', () => {
    service.approveReservation('res-1').subscribe();

    const request = http.expectOne('/api/reservations/res-1/approve');

    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toBeNull();
    request.flush(reservation({ status: 'APPROVED', statusLabel: 'Aprovada' }));
  });

  it('should reject a reservation with the justification (RF032, RN021)', () => {
    service.rejectReservation('res-1', 'Espaço em manutenção.').subscribe();

    const request = http.expectOne('/api/reservations/res-1/reject');

    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ justification: 'Espaço em manutenção.' });
    request.flush(reservation({ status: 'REJECTED', statusLabel: 'Reprovada' }));
  });

  it('should read one page of the pending software requests (RF033)', () => {
    service.pendingSoftware(0, 20).subscribe();

    const request = http.expectOne('/api/software-requests/pending?page=0&size=20');

    expect(request.request.method).toBe('GET');
    request.flush(pageOf([softwareRequest()]));
  });

  it('should read one page of the approved software requests waiting for installation (RF036)', () => {
    service.approvedSoftware(2, 50).subscribe();

    const request = http.expectOne('/api/software-requests/approved?page=2&size=50');

    expect(request.request.method).toBe('GET');
    request.flush(pageOf([softwareRequest({ status: 'APPROVED', statusLabel: 'Aprovada' })]));
  });

  it('should approve a software request without a body (RF034)', () => {
    service.approveSoftware('sol-1').subscribe();

    const request = http.expectOne('/api/software-requests/sol-1/approve');

    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toBeNull();
    request.flush(softwareRequest({ status: 'APPROVED', statusLabel: 'Aprovada' }));
  });

  it('should reject a software request with the justification (RF035, RN021)', () => {
    service.rejectSoftware('sol-1', 'Sem licença disponível.').subscribe();

    const request = http.expectOne('/api/software-requests/sol-1/reject');

    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ justification: 'Sem licença disponível.' });
    request.flush(softwareRequest({ status: 'REJECTED', statusLabel: 'Reprovada' }));
  });

  it('should register the conclusion of the installation (RF036)', () => {
    service.install('sol-1').subscribe();

    const request = http.expectOne('/api/software-requests/sol-1/install');

    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toBeNull();
    request.flush(softwareRequest({ status: 'INSTALLED', statusLabel: 'Instalada' }));
  });
});
