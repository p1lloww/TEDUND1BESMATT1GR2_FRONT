import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { account } from '../../academic/testing/academic.fixtures';
import { Accounts } from './accounts.service';

describe('Accounts', () => {
  let service: Accounts;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Accounts);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should read the account of the professor (EST-11)', () => {
    service.get('conta-1').subscribe();

    expect(http.expectOne('/api/accounts/conta-1').request.method).toBe('GET');
  });

  it('should grant and revoke a profile (RF019)', () => {
    service.grant('conta-1', 'COLLABORATOR').subscribe();
    expect(http.expectOne('/api/accounts/conta-1/roles/COLLABORATOR').request.method).toBe('PUT');

    service.revoke('conta-1', 'COLLABORATOR').subscribe();
    const revoke = http.expectOne('/api/accounts/conta-1/roles/COLLABORATOR/revoke');
    expect(revoke.request.method).toBe('PATCH');
    revoke.flush(account());
  });

  it('should ask the back-end for the password link (IDA-09)', () => {
    service.sendPasswordLink('conta-1').subscribe();

    const request = http.expectOne('/api/accounts/conta-1/password-link');
    expect(request.request.method).toBe('POST');
    request.flush({ purpose: 'INVITE', emailSent: true });
  });
});
