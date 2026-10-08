import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { fakeToken } from '../../../../core/auth/testing';
import { API_BASE_URL } from '../../../../core/http/api-url';
import { Login } from './login';

describe('Login', () => {
  let http: HttpTestingController;
  let navigate: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });

  afterEach(() => {
    http.verify();
    sessionStorage.clear();
  });

  async function render(inputs: Record<string, string> = {}) {
    const fixture = TestBed.createComponent(Login);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const type = async (id: string, value: string) => {
      const input = root.querySelector<HTMLInputElement>(`#${id}`)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    const submit = async () => {
      root.querySelector('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
    };
    return { fixture, root, type, submit };
  }

  it('avisa que a sessão expirou', async () => {
    const { root } = await render({ sessaoExpirada: 'true' });
    expect(root.textContent).toContain('Sua sessão expirou');
  });

  it('não envia o formulário vazio e sinaliza os obrigatórios', async () => {
    const { root, submit } = await render();
    await submit();
    http.expectNone(`${API_BASE_URL}/auth/login`);
    expect(root.querySelectorAll('.field__error').length).toBe(2);
  });

  it('entra e segue para a rota pedida', async () => {
    const { type, submit } = await render({ returnUrl: '/espacos' });
    await type('login', 'ana@ucsal.br');
    await type('password', 'segredo');
    await submit();
    http
      .expectOne(`${API_BASE_URL}/auth/login`)
      .flush({ token: fakeToken(600), roles: ['USER'], mustChangePassword: false });
    expect(navigate).toHaveBeenCalledWith('/espacos');
  });

  it('ignora destinos externos no returnUrl', async () => {
    const { type, submit } = await render({ returnUrl: '//site-malicioso.com' });
    await type('login', 'ana@ucsal.br');
    await type('password', 'segredo');
    await submit();
    http
      .expectOne(`${API_BASE_URL}/auth/login`)
      .flush({ token: fakeToken(600), roles: ['USER'], mustChangePassword: false });
    expect(navigate).toHaveBeenCalledWith('/inicio');
  });

  it('redireciona para a troca de senha quando a conta exige', async () => {
    const { type, submit } = await render();
    await type('login', 'ana@ucsal.br');
    await type('password', 'temporaria');
    await submit();
    http
      .expectOne(`${API_BASE_URL}/auth/login`)
      .flush({ token: fakeToken(600), roles: ['USER'], mustChangePassword: true });
    expect(navigate).toHaveBeenCalledWith('/identidade/trocar-senha');
  });

  it('exibe a mensagem de credenciais inválidas', async () => {
    const { fixture, root, type, submit } = await render();
    await type('login', 'ana@ucsal.br');
    await type('password', 'errada');
    await submit();
    http
      .expectOne(`${API_BASE_URL}/auth/login`)
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable();
    expect(root.textContent).toContain('Login ou senha inválidos.');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('mostra o erro do back junto ao campo', async () => {
    const { fixture, root, type, submit } = await render();
    await type('login', 'ana@ucsal.br');
    await type('password', 'x');
    await submit();
    http.expectOne(`${API_BASE_URL}/auth/login`).flush(
      {
        status: 400,
        error: 'Requisição inválida',
        message: 'Há campos inválidos na requisição.',
        fields: [{ field: 'login', message: 'E-mail inválido.' }],
      },
      { status: 400, statusText: 'Bad Request' },
    );
    await fixture.whenStable();
    expect(root.querySelector('.field__error')?.textContent).toContain('E-mail inválido.');
  });
});
