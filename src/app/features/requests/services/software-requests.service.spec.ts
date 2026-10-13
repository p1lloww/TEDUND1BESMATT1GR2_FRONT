import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { MyRequest } from '../models/software-request';
import { catalogSpace, myRequest, softwareRequest } from '../testing/requests.fixtures';
import { SoftwareRequests } from './software-requests.service';

const DATA = {
  computerLabId: 'lab-1',
  items: [
    {
      softwareName: 'IntelliJ IDEA',
      downloadUrl: 'https://www.jetbrains.com/idea/download',
      licenseType: 'PROPRIETARY' as const,
      purpose: 'Aulas de Java.',
    },
  ],
};

describe('SoftwareRequests', () => {
  let service: SoftwareRequests;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(SoftwareRequests);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should keep only the software requests of "my requests"', () => {
    let mine: MyRequest[] = [];
    service.mine().subscribe((requests) => (mine = requests));

    http
      .expectOne('/api/my-requests')
      .flush([myRequest(), myRequest({ id: 'res-1', type: 'RESERVATION' })]);

    expect(mine.map((request) => request.id)).toEqual(['sol-1']);
  });

  it('should read the spaces of the institution of the user (RN030)', () => {
    service.spaces().subscribe();

    const request = http.expectOne('/api/spaces/catalog');

    expect(request.request.method).toBe('GET');
    request.flush([catalogSpace()]);
  });

  it('should read one request with its items', () => {
    service.get('sol-1').subscribe();

    http.expectOne('/api/software-requests/sol-1').flush(softwareRequest());
  });

  it('should create a request for a lab with its items (RF044)', () => {
    service.create(DATA).subscribe();

    const request = http.expectOne('/api/software-requests');

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(DATA);
    request.flush(softwareRequest());
  });

  it('should update a request (RF045)', () => {
    service.update('sol-1', DATA).subscribe();

    const request = http.expectOne('/api/software-requests/sol-1');

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(DATA);
    request.flush(softwareRequest());
  });

  it('should cancel a request (RF046)', () => {
    service.cancel('sol-1').subscribe();

    const request = http.expectOne('/api/software-requests/sol-1/cancel');

    expect(request.request.method).toBe('PATCH');
    request.flush(softwareRequest({ status: 'CANCELED', statusLabel: 'Cancelada' }));
  });
});
