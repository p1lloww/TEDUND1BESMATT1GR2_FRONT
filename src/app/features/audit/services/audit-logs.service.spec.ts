import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuditLogs } from './audit-logs.service';

describe('AuditLogs', () => {
  let service: AuditLogs;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AuditLogs);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should search by period, user, operation and entity (RF022)', () => {
    service
      .search(
        {
          from: '2026-10-01',
          to: '2026-10-12',
          accountId: 'acc-1',
          operationType: 'DEACTIVATE',
          entityType: 'Institution',
        },
        2,
        20,
      )
      .subscribe();

    const request = http.expectOne((candidate) => candidate.url === '/api/audit-logs');
    const params = request.request.params;

    expect(params.get('from')).toBe('2026-10-01');
    expect(params.get('to')).toBe('2026-10-12');
    expect(params.get('accountId')).toBe('acc-1');
    expect(params.get('operationType')).toBe('DEACTIVATE');
    expect(params.get('entityType')).toBe('Institution');
    expect(params.get('page')).toBe('2');
    request.flush({ content: [], page: 2, size: 20, totalElements: 0, totalPages: 0 });
  });

  it('should leave the empty filters out', () => {
    service.search({ from: '', operationType: '', entityType: '' }, 0, 20).subscribe();

    const request = http.expectOne((candidate) => candidate.url === '/api/audit-logs');

    expect(request.request.params.keys().sort()).toEqual(['page', 'size']);
    request.flush({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 });
  });

  it('should list the entity types for the filter', () => {
    let types: string[] = [];
    service.entityTypes().subscribe((found) => (types = found));

    http.expectOne('/api/audit-logs/entity-types').flush(['Institution', 'UserAccount']);

    expect(types).toEqual(['Institution', 'UserAccount']);
  });

  it('should ask once for the login of each account', () => {
    let logins: ReadonlyMap<string, string> = new Map();
    service.loginsOf(['acc-1', 'acc-1', 'acc-2']).subscribe((found) => (logins = found));

    http.expectOne('/api/accounts/acc-1').flush({ id: 'acc-1', login: 'admin@ucsal.br' });
    http.expectOne('/api/accounts/acc-2').flush({ id: 'acc-2', login: 'maria@ucsal.br' });

    expect(logins.get('acc-1')).toBe('admin@ucsal.br');
    expect(logins.get('acc-2')).toBe('maria@ucsal.br');

    service.loginsOf(['acc-1', 'acc-2']).subscribe();

    http.expectNone('/api/accounts/acc-1');
  });

  it('should keep the other logins when one account cannot be read', () => {
    let logins: ReadonlyMap<string, string> = new Map();
    service.loginsOf(['acc-1', 'acc-gone']).subscribe((found) => (logins = found));

    http.expectOne('/api/accounts/acc-1').flush({ id: 'acc-1', login: 'admin@ucsal.br' });
    http.expectOne('/api/accounts/acc-gone').flush(null, { status: 404, statusText: 'Not Found' });

    expect(logins.get('acc-1')).toBe('admin@ucsal.br');
    expect(logins.has('acc-gone')).toBe(false);
  });

  it('should suggest users from the professors, with the account of each one', () => {
    let names: string[] = [];
    service
      .searchUsers('Maria')
      .subscribe((users) => (names = users.map((user) => user.accountId)));

    const request = http.expectOne((candidate) => candidate.url === '/api/professors');

    expect(request.request.params.get('name')).toBe('Maria');
    // Docente inativo também tem registros: o filtro não restringe por situação.
    expect(request.request.params.has('status')).toBe(false);

    request.flush({
      content: [
        { id: 'prof-7', accountId: 'acc-7', fullName: 'Maria Souza', email: 'maria@ucsal.br' },
      ],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
    });

    expect(names).toEqual(['acc-7']);
  });
});
