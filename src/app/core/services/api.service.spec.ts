import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { Api } from './api.service';

describe('Api', () => {
  let service: Api;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(Api);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should prefix the endpoint with the API base URL', () => {
    service.get('/institutions').subscribe();

    const request = httpTesting.expectOne(`${environment.apiUrl}/institutions`);
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });

  it('should add the leading slash when the endpoint has none', () => {
    service.get('institutions').subscribe();

    httpTesting.expectOne(`${environment.apiUrl}/institutions`).flush([]);
  });

  it('should send the body with the matching HTTP method', () => {
    const body = { name: 'UCSal' };

    service.post('/institutions', body).subscribe();
    service.put('/institutions/1', body).subscribe();
    service.patch('/institutions/1/deactivate', {}).subscribe();

    const post = httpTesting.expectOne(`${environment.apiUrl}/institutions`);
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual(body);
    post.flush({});

    const put = httpTesting.expectOne(`${environment.apiUrl}/institutions/1`);
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual(body);
    put.flush({});

    const patch = httpTesting.expectOne(`${environment.apiUrl}/institutions/1/deactivate`);
    expect(patch.request.method).toBe('PATCH');
    patch.flush({});
  });
});
