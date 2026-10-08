import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ApiService } from './api.service';
import { API_BASE_URL, isApiUrl } from './api-url';

describe('ApiService', () => {
  let api: ApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('monta a URL a partir do ambiente e envia filtros preenchidos', () => {
    api.get('/institutions', { name: 'ucsal', status: '', page: 0, empty: null }).subscribe();
    const req = http.expectOne((r) => r.url === `${API_BASE_URL}/institutions`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('name')).toBe('ucsal');
    expect(req.request.params.get('page')).toBe('0');
    expect(req.request.params.has('status')).toBe(false);
    expect(req.request.params.has('empty')).toBe(false);
    req.flush([]);
  });

  it('envia JSON nas operações de escrita', () => {
    api.post('institutions', { acronym: 'UCSAL' }).subscribe();
    const req = http.expectOne(`${API_BASE_URL}/institutions`);
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('Content-Type')).toBe('application/json');
    expect(req.request.body).toEqual({ acronym: 'UCSAL' });
    req.flush({});
  });

  it('reconhece URLs da API', () => {
    expect(isApiUrl(`${API_BASE_URL}/auth/login`)).toBe(true);
    expect(isApiUrl('https://outro-site.com/auth/login')).toBe(false);
  });
});
