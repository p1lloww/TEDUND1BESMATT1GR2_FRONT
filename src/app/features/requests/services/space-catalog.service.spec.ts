import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { Availability, CatalogSpaceDetails } from '../models/space-catalog';
import { catalogSpaceDetails } from '../testing/requests.fixtures';
import { SpaceCatalog } from './space-catalog.service';

describe('SpaceCatalog', () => {
  let service: SpaceCatalog;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SpaceCatalog);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should read the spaces with resources and reserved periods (RF038)', () => {
    let spaces: CatalogSpaceDetails[] = [];
    service.list().subscribe((answer) => (spaces = answer));

    const request = http.expectOne('/api/spaces/catalog');
    expect(request.request.method).toBe('GET');
    request.flush([catalogSpaceDetails()]);

    expect(spaces).toEqual([catalogSpaceDetails()]);
  });

  it('should send the range of the reserved periods (D39)', () => {
    service.list('2026-10-20', '2026-10-21').subscribe();

    http.expectOne('/api/spaces/catalog?from=2026-10-20&to=2026-10-21').flush([]);
  });

  it('should ask the back-end whether a space is available in a period (RN020)', () => {
    let answer: Availability | undefined;
    service
      .availability('lab-1', { date: '2026-10-20', startTime: '08:00', endTime: '10:00' })
      .subscribe((availability) => (answer = availability));

    const request = http.expectOne(
      '/api/reservations/availability?spaceId=lab-1&date=2026-10-20&startTime=08:00&endTime=10:00',
    );
    expect(request.request.method).toBe('GET');
    request.flush({
      spaceId: 'lab-1',
      date: '2026-10-20',
      startTime: '08:00',
      endTime: '10:00',
      available: false,
    });

    expect(answer?.available).toBe(false);
  });
});
