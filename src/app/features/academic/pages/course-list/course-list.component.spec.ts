import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { academicCenter, course, pageOf, shift } from '../../testing/academic.fixtures';
import { PageDriver } from '../../../../shared/testing/page-driver';
import { CourseList } from './course-list.component';

describe('CourseList', () => {
  let http: HttpTestingController;
  let page: PageDriver<CourseList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CourseList],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    page = new PageDriver(TestBed.createComponent(CourseList));
    page.fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
  });

  function expectCourses() {
    return http.expectOne((candidate) => candidate.url === '/api/courses');
  }

  function expectCenters() {
    return http.expectOne((candidate) => candidate.url === '/api/academic-centers');
  }

  it('should list the courses with center, shifts, coordinator and status', async () => {
    expectCourses().flush(
      pageOf([
        course({
          shifts: [shift(), shift({ id: 'turno-3', name: 'Noturno' })],
          currentCoordinator: {
            id: 'c-1',
            professorId: 'doc-1',
            professorName: 'Ana Souza',
            startedAt: '2026-10-06',
            endedAt: null,
          },
        }),
        course({ id: 'curso-2', acronym: 'ADM', description: 'Administração', status: 'INACTIVE' }),
      ]),
    );
    expectCenters().flush(pageOf([academicCenter()]));
    await page.settle();

    const rows = page.rows();

    expect(rows[0]).toContain('ESW');
    expect(rows[0]).toContain('Engenharia de Software');
    expect(rows[0]).toContain('Escola de Engenharias');
    expect(rows[0]).toContain('Matutino, Noturno');
    expect(rows[0]).toContain('Ana Souza');
    expect(rows[1]).toContain('Não definido');
    expect(rows[1]).toContain('Inativo');
    expect(page.element.querySelector('a[aria-label="Abrir ESW"]')?.getAttribute('href')).toBe(
      '/curso-1',
    );
  });

  it('should search with the typed filters, trimmed (RF020)', async () => {
    expectCourses().flush(pageOf([]));
    expectCenters().flush(pageOf([academicCenter()]));
    await page.settle();

    page.fixture.componentInstance['filters'].controls.centerId.setValue('ca-1');
    await page.type('input[formControlName="acronym"]', ' ESW ');
    await page.click('Filtrar');

    const request = expectCourses();

    expect(request.request.params.get('acronym')).toBe('ESW');
    expect(request.request.params.get('centerId')).toBe('ca-1');
    expect(request.request.params.get('page')).toBe('0');
    request.flush(pageOf([]));
    await page.settle();

    expect(page.text).toContain('Nenhum curso encontrado');
  });

  it('should keep the list working when the centers do not load', async () => {
    expectCenters().flush(null, { status: 500, statusText: 'Erro' });
    expectCourses().flush(pageOf([course()]));
    await page.settle();

    expect(page.rows()).toHaveLength(1);
  });
});
