import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, of } from 'rxjs';

import { ConfirmationOptions } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { Confirmation } from '../../../../shared/components/confirmation-dialog/confirmation.service';
import { PromptOptions } from '../../../../shared/components/prompt-dialog/prompt-dialog.component';
import { Prompt } from '../../../../shared/components/prompt-dialog/prompt.service';
import { account, apiErrorBody, professor } from '../../testing/academic.fixtures';
import { PageDriver } from '../../../../shared/testing/page-driver';
import { ProfessorDetailsPage } from './professor-details.component';

describe('ProfessorDetailsPage', () => {
  let http: HttpTestingController;
  let page: PageDriver<ProfessorDetailsPage>;
  let confirmations: ConfirmationOptions[];
  let confirmAnswer: boolean;
  let prompts: PromptOptions<unknown>[];
  let promptAnswer: string | null;

  beforeEach(async () => {
    confirmations = [];
    confirmAnswer = true;
    prompts = [];
    promptAnswer = 'Aposentadoria';

    await TestBed.configureTestingModule({
      imports: [ProfessorDetailsPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 'doc-1' }) } },
        },
        {
          provide: Confirmation,
          useValue: {
            confirm: (options: ConfirmationOptions) => {
              confirmations.push(options);
              return of(confirmAnswer);
            },
          },
        },
        {
          provide: Prompt,
          useValue: {
            // Como o diálogo real: grava com o valor digitado e emite o que a gravação devolveu.
            ask: (options: PromptOptions<unknown>): Observable<unknown> => {
              prompts.push(options);
              return promptAnswer === null ? of(undefined) : options.submit(promptAnswer);
            },
          },
        },
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    page = new PageDriver(TestBed.createComponent(ProfessorDetailsPage));
    page.fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
  });

  async function load(value = professor(), owner = account()): Promise<void> {
    http.expectOne('/api/professors/doc-1').flush(value);
    await page.settle();
    http.expectOne('/api/accounts/conta-1').flush(owner);
    await page.settle();
  }

  function roleButton(label: string): HTMLButtonElement {
    const button = page.element.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);

    if (!button) {
      throw new Error(`Botão não encontrado: ${label}`);
    }

    return button;
  }

  it('should show the data, the account and the status history', async () => {
    await load(
      professor({
        statusHistory: [
          {
            id: 'h-1',
            status: 'ACTIVE',
            reason: null,
            changedAt: '2026-10-06T12:00:00Z',
            changedByAccountId: 'admin',
          },
        ],
      }),
    );
    http.expectOne('/api/accounts/admin').flush(account({ id: 'admin', login: 'admin@ucsal.br' }));
    await page.settle();

    expect(page.element.querySelector('h1')?.textContent).toContain('Ana Souza');
    expect(page.text).toContain('M-100');
    expect(page.text).toContain('(71) 99999-0000');
    expect(page.button('Escola de Engenharias').getAttribute('href')).toBe(
      '/academic/centros/ca-1',
    );
    expect(page.text).toContain('Liberado');
    expect(page.text).toContain('Convite pendente');
    expect(page.rows()[0]).toContain('Ativo');
  });

  it('should show the administrator responsible for each history entry (RF018)', async () => {
    await load(
      professor({
        statusHistory: [
          {
            id: 'h-2',
            status: 'INACTIVE',
            reason: 'Aposentadoria',
            changedAt: '2026-10-12T12:00:00Z',
            changedByAccountId: 'admin',
          },
          {
            id: 'h-1',
            status: 'ACTIVE',
            reason: null,
            changedAt: '2026-10-06T12:00:00Z',
            changedByAccountId: 'admin',
          },
        ],
      }),
    );

    // Uma busca só por conta, mesmo com dois registros do mesmo administrador.
    http.expectOne('/api/accounts/admin').flush(account({ id: 'admin', login: 'admin@ucsal.br' }));
    await page.settle();

    expect(page.rows()[0]).toContain('admin@ucsal.br');
    expect(page.rows()[1]).toContain('admin@ucsal.br');
  });

  it('should keep the history when the responsible cannot be loaded', async () => {
    await load(
      professor({
        statusHistory: [
          {
            id: 'h-1',
            status: 'ACTIVE',
            reason: null,
            changedAt: '2026-10-06T12:00:00Z',
            changedByAccountId: 'admin',
          },
        ],
      }),
    );

    http
      .expectOne('/api/accounts/admin')
      .flush(apiErrorBody(404, 'Conta de acesso não encontrada.'), {
        status: 404,
        statusText: 'Not Found',
      });
    await page.settle();

    expect(page.rows()[0]).toContain('Ativo');
    expect(page.rows()[0]).not.toContain('admin@ucsal.br');
  });

  it('should deactivate with the reason, which goes to the history (RF017)', async () => {
    await load();
    await page.click('Inativar docente');

    expect(prompts[0].title).toBe('Inativar Ana Souza?');

    const request = http.expectOne('/api/professors/doc-1/deactivate');

    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ reason: 'Aposentadoria' });
    request.flush(
      professor({
        status: 'INACTIVE',
        statusHistory: [
          {
            id: 'h-2',
            status: 'INACTIVE',
            reason: 'Aposentadoria',
            changedAt: '2026-10-12T12:00:00Z',
            changedByAccountId: 'admin',
          },
        ],
      }),
    );
    await page.settle();
    http
      .expectOne('/api/accounts/conta-1')
      .flush(account({ active: false, roles: ['COLLABORATOR', 'USER'] }));
    http.expectOne('/api/accounts/admin').flush(account({ id: 'admin', login: 'admin@ucsal.br' }));
    await page.settle();

    expect(page.text).toContain('Docente inativado.');
    expect(page.rows()[0]).toContain('Aposentadoria');
    expect(page.rows()[0]).toContain('admin@ucsal.br');
    // Conta bloqueada: os perfis aparecem só para leitura.
    expect(page.text).toContain('Colaborador');
    expect(page.element.querySelector('button[aria-label^="Revogar"]')).toBeNull();
    expect(page.text).toContain('Bloqueado');
    expect(page.text).toContain('os perfis não podem ser alterados');
    expect(page.text).not.toContain('Reenviar convite');
  });

  it('should not deactivate when the reason dialog is cancelled', async () => {
    promptAnswer = null;
    await load();
    await page.click('Inativar docente');

    http.expectNone('/api/professors/doc-1/deactivate');
  });

  it('should grant a profile (RF019)', async () => {
    await load();
    roleButton('Atribuir o perfil Colaborador').click();
    await page.settle();

    const request = http.expectOne('/api/accounts/conta-1/roles/COLLABORATOR');

    expect(request.request.method).toBe('PUT');
    request.flush(account({ roles: ['USER', 'COLLABORATOR'] }));
    await page.settle();

    expect(page.text).toContain('Perfil Colaborador atribuído.');
    expect(roleButton('Revogar o perfil Colaborador')).toBeTruthy();
  });

  it('should revoke a profile after confirmation (RF019)', async () => {
    await load(professor(), account({ roles: ['USER', 'ADMIN'] }));
    roleButton('Revogar o perfil Administrador').click();
    await page.settle();

    expect(confirmations[0].title).toBe('Revogar o perfil Administrador?');

    const request = http.expectOne('/api/accounts/conta-1/roles/ADMIN/revoke');

    expect(request.request.method).toBe('PATCH');
    request.flush(account());
    await page.settle();

    expect(page.text).toContain('Perfil Administrador revogado.');
  });

  it('should show the refusal of the back-end when revoking', async () => {
    await load();
    roleButton('Revogar o perfil Usuário').click();
    await page.settle();

    http
      .expectOne('/api/accounts/conta-1/roles/USER/revoke')
      .flush(apiErrorBody(422, 'O docente precisa manter o perfil Usuário.'), {
        status: 422,
        statusText: 'Unprocessable Entity',
      });
    await page.settle();

    expect(page.text).toContain('O docente precisa manter o perfil Usuário.');
  });

  it('should not revoke when the confirmation is cancelled', async () => {
    confirmAnswer = false;
    await load();
    roleButton('Revogar o perfil Usuário').click();
    await page.settle();

    http.expectNone('/api/accounts/conta-1/roles/USER/revoke');
  });

  it('should resend the invitation while the password is not defined (D25)', async () => {
    await load();
    await page.click('Reenviar convite');

    const request = http.expectOne('/api/accounts/conta-1/password-link');

    expect(request.request.method).toBe('POST');
    request.flush({ purpose: 'INVITE', emailSent: true });
    await page.settle();

    expect(page.text).toContain('O convite foi enviado para ana@ucsal.br.');
  });

  it('should send the reset link once the password is defined (IDA-09)', async () => {
    await load(professor(), account({ passwordDefined: true }));

    expect(page.text).toContain('Definida pelo docente');

    await page.click('Enviar link de redefinição');

    http
      .expectOne('/api/accounts/conta-1/password-link')
      .flush({ purpose: 'RESET', emailSent: false });
    await page.settle();

    expect(page.text).toContain(
      'O link de redefinição de senha foi gerado, mas o e-mail não saiu.',
    );
  });

  it('should say when the professor has no access account', async () => {
    http.expectOne('/api/professors/doc-1').flush(professor({ accountId: null }));
    await page.settle();

    expect(page.text).toContain('Este docente não tem conta de acesso.');
  });
});
