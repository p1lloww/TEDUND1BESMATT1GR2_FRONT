import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';

import { provideSceaMaterial } from '../../../../core/material/material.providers';
import { PageDriver } from '../../../../shared/testing/page-driver';
import { AuditLog } from '../../models/audit';
import { AuditHome } from './audit-home.component';

function log(overrides: Partial<AuditLog> = {}): AuditLog {
  return {
    id: 'log-1',
    occurredAt: '2026-10-12T18:10:04-03:00',
    actorAccountId: 'acc-1',
    operationType: 'DEACTIVATE',
    entityType: 'Institution',
    entityId: 'ies-1',
    previousValues: { name: 'UCSal', status: 'ACTIVE' },
    newValues: { name: 'UCSal', status: 'INACTIVE' },
    ...overrides,
  };
}

function pageOf(content: AuditLog[], totalElements = content.length) {
  return { content, page: 0, size: 20, totalElements, totalPages: 1 };
}

describe('AuditHome', () => {
  let http: HttpTestingController;
  let page: PageDriver<AuditHome>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AuditHome],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideSceaMaterial()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    page = new PageDriver(TestBed.createComponent(AuditHome));
    page.fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
  });

  function expectLogs() {
    return http.expectOne((candidate) => candidate.url === '/api/audit-logs');
  }

  async function load(logs: AuditLog[] = [log()], logins: Record<string, string> = {}) {
    http.expectOne('/api/audit-logs/entity-types').flush(['Institution', 'UserAccount']);
    expectLogs().flush(pageOf(logs));
    await page.settle();

    for (const [id, login] of Object.entries(logins)) {
      http.expectOne(`/api/accounts/${id}`).flush({ id, login });
    }

    await page.settle();
  }

  /** As linhas de registro, sem as linhas de valores que acompanham cada uma. */
  function logRows(): string[] {
    return Array.from(page.element.querySelectorAll('tr.mat-mdc-row:not(.audit-detail-row)')).map(
      (row) => (row.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );
  }

  it('should list the records with date, user, operation and entity', async () => {
    await load(
      [log(), log({ id: 'log-2', operationType: 'AUTHENTICATION', entityType: 'UserAccount' })],
      { 'acc-1': 'admin@ucsal.br' },
    );

    const rows = logRows();

    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain('12/10/2026');
    expect(rows[0]).toContain('admin@ucsal.br');
    expect(rows[0]).toContain('Inativação');
    expect(rows[0]).toContain('IES');
    expect(rows[0]).toContain('ies-1');
    expect(rows[1]).toContain('Autenticação');
    expect(rows[1]).toContain('Conta de usuário');
  });

  it('should say when the record has no responsible user', async () => {
    await load([log({ actorAccountId: null })]);

    expect(logRows()[0]).toContain('Não registrado');
  });

  it('should fall back to the account id when the login cannot be read', async () => {
    http.expectOne('/api/audit-logs/entity-types').flush([]);
    expectLogs().flush(pageOf([log()]));
    await page.settle();
    http.expectOne('/api/accounts/acc-1').flush(null, { status: 404, statusText: 'Not Found' });
    await page.settle();

    expect(logRows()[0]).toContain('acc-1');
  });

  it('should show previous and new values side by side on demand (RF022)', async () => {
    await load([log()], { 'acc-1': 'admin@ucsal.br' });

    expect(page.element.querySelector('.audit-values')).toBeNull();

    await page.click('Ver valores');

    const values = Array.from(page.element.querySelectorAll('.audit-values tbody tr')).map((row) =>
      (row.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );

    expect(values).toEqual(['Nome UCSal UCSal', 'Situação ACTIVE INACTIVE (alterado)']);
    expect(
      page.element.querySelector('.audit-detail-row--open .audit-values__changed'),
    ).not.toBeNull();

    await page.click('Ocultar valores');

    expect(page.element.querySelector('.audit-values')).toBeNull();
  });

  it('should not offer values for a record that has none', async () => {
    await load([log({ previousValues: {}, newValues: {} })], { 'acc-1': 'admin@ucsal.br' });

    expect(logRows()[0]).toContain('Sem valores');
    expect(page.element.querySelector('.cell-actions button')).toBeNull();
  });

  it('should fill the entity filter with the types that have records', async () => {
    await load([], {});

    expect(page.fixture.componentInstance['entityTypes']()).toEqual(['Institution', 'UserAccount']);
  });

  it('should filter by period, operation and entity from the first page', async () => {
    await load([], {});

    await page.type('input[formControlName="from"]', '01/10/2026');
    await page.type('input[formControlName="to"]', '12/10/2026');
    page.fixture.componentInstance['filters'].patchValue({
      operationType: 'DEACTIVATE',
      entityType: 'Institution',
    });
    await page.click('Filtrar');

    const params = expectLogs().request.params;

    expect(params.get('from')).toBe('2026-10-01');
    expect(params.get('to')).toBe('2026-10-12');
    expect(params.get('operationType')).toBe('DEACTIVATE');
    expect(params.get('entityType')).toBe('Institution');
    expect(params.get('page')).toBe('0');
    expect(params.has('accountId')).toBe(false);
  });

  it('should filter by the account of the chosen user', async () => {
    await load([], {});

    page.fixture.componentInstance['selectUser']({
      option: {
        value: { accountId: 'acc-7', fullName: 'Maria Souza', email: 'maria@ucsal.br' },
      },
    } as MatAutocompleteSelectedEvent);
    await page.settle();
    await page.click('Filtrar');

    expect(expectLogs().request.params.get('accountId')).toBe('acc-7');
  });

  it('should not search with a typed name that was not chosen from the list', async () => {
    await load([], {});

    await page.type('input[placeholder="Digite o nome do docente"]', 'Maria');
    await page.click('Filtrar');

    http.expectNone((candidate) => candidate.url === '/api/audit-logs');
    expect(page.errors()).toEqual(['Escolha um usuário da lista ou limpe o campo.']);
  });

  it('should not search with a date that is not a date', async () => {
    await load([], {});

    await page.type('input[formControlName="from"]', '31/02/2026');
    await page.click('Filtrar');

    http.expectNone((candidate) => candidate.url === '/api/audit-logs');
    expect(page.errors()).toEqual(['Informe a data como dd/mm/aaaa.']);
  });

  it('should clear every filter and search again', async () => {
    await load([], {});
    await page.type('input[formControlName="from"]', '01/10/2026');
    await page.click('Filtrar');
    expectLogs().flush(pageOf([]));

    await page.click('Limpar filtros');

    expect(expectLogs().request.params.keys().sort()).toEqual(['page', 'size']);
    expect(page.input('input[formControlName="from"]').value).toBe('');
  });

  it('should say what to do when nothing was found', async () => {
    await load([], {});

    expect(page.text).toContain('Nenhum registro encontrado. Ajuste os filtros.');
  });

  it('should show the failure when the records cannot be loaded', async () => {
    http.expectOne('/api/audit-logs/entity-types').flush([]);
    expectLogs().flush(null, { status: 500, statusText: 'Server Error' });
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'Não foi possível carregar os logs. Tente novamente.',
    );
  });
});
