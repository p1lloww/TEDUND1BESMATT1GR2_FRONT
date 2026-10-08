import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { API_BASE_URL } from '../http/api-url';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';
import { fakeToken } from './testing';

describe('authInterceptor', () => {
  let client: HttpClient;
  let http: HttpTestingController;
  let auth: AuthService;
  let navigate: ReturnType<typeof vi.spyOn>;
  const token = fakeToken(600);

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    http.verify();
    sessionStorage.clear();
  });

  function signIn(): void {
    auth.login({ login: 'ana@ucsal.br', password: 'x' }).subscribe();
    http
      .expectOne(`${API_BASE_URL}/auth/login`)
      .flush({ token, roles: ['USER'], mustChangePassword: false });
  }

  it('anexa o token nas requisições à API', () => {
    signIn();
    client.get(`${API_BASE_URL}/institutions`).subscribe();
    const request = http.expectOne(`${API_BASE_URL}/institutions`);
    expect(request.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    request.flush([]);
  });

  it('não envia o token a outros endereços', () => {
    signIn();
    client.get('https://outro-site.com/dados').subscribe();
    const request = http.expectOne('https://outro-site.com/dados');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });

  it('não envia cabeçalho quando não há sessão', () => {
    client.get(`${API_BASE_URL}/institutions`).subscribe();
    const request = http.expectOne(`${API_BASE_URL}/institutions`);
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush([]);
  });

  it('leva ao login com aviso quando a API responde 401', () => {
    signIn();
    client.get(`${API_BASE_URL}/institutions`).subscribe({ error: () => undefined });
    http
      .expectOne(`${API_BASE_URL}/institutions`)
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.token()).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/identidade/login'], {
      queryParams: { sessaoExpirada: 'true' },
    });
  });

  it('não trata como sessão expirada o 401 de credenciais inválidas no login', () => {
    client.post(`${API_BASE_URL}/auth/login`, {}).subscribe({ error: () => undefined });
    http
      .expectOne(`${API_BASE_URL}/auth/login`)
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(navigate).not.toHaveBeenCalled();
  });
});
