import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { academicCenter, pageOf, professor } from '../../testing/academic.fixtures';
import { PageDriver } from '../../../../shared/testing/page-driver';
import { ProfessorList } from './professor-list.component';

describe('ProfessorList', () => {
  let http: HttpTestingController;
  let page: PageDriver<ProfessorList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProfessorList],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    page = new PageDriver(TestBed.createComponent(ProfessorList));
    page.fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
  });

  function expectProfessors() {
    return http.expectOne((candidate) => candidate.url === '/api/professors');
  }

  function expectCenters() {
    return http.expectOne((candidate) => candidate.url === '/api/academic-centers');
  }

  it('should list the professors with registration, center, contact and status', async () => {
    expectProfessors().flush(
      pageOf([professor(), professor({ id: 'doc-2', fullName: 'Bruno Lima', status: 'INACTIVE' })]),
    );
    expectCenters().flush(pageOf([academicCenter()]));
    await page.settle();

    const rows = page.rows();

    expect(rows[0]).toContain('Ana Souza');
    expect(rows[0]).toContain('Matrícula M-100');
    expect(rows[0]).toContain('Escola de Engenharias');
    expect(rows[0]).toContain('ana@ucsal.br');
    expect(rows[0]).toContain('(71) 99999-0000');
    expect(rows[1]).toContain('Inativo');
    expect(
      page.element.querySelector('a[aria-label="Abrir Ana Souza"]')?.getAttribute('href'),
    ).toBe('/doc-1');
  });

  it('should search by name, registration, center and status (RF020)', async () => {
    expectProfessors().flush(pageOf([]));
    expectCenters().flush(pageOf([academicCenter()]));
    await page.settle();

    const filters = page.fixture.componentInstance['filters'].controls;
    filters.centerId.setValue('ca-1');
    filters.status.setValue('ACTIVE');
    await page.type('input[formControlName="name"]', ' Ana ');
    await page.type('input[formControlName="registrationNumber"]', 'M-100');
    await page.click('Filtrar');

    const request = expectProfessors();

    expect(request.request.params.get('name')).toBe('Ana');
    expect(request.request.params.get('registrationNumber')).toBe('M-100');
    expect(request.request.params.get('centerId')).toBe('ca-1');
    expect(request.request.params.get('status')).toBe('ACTIVE');
    request.flush(pageOf([]));
  });
});
