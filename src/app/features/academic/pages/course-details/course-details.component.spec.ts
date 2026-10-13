import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { ConfirmationOptions } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { Confirmation } from '../../../../shared/components/confirmation-dialog/confirmation.service';
import { ProfessorOption } from '../../models/academic';
import { apiErrorBody, course, pageOf } from '../../testing/academic.fixtures';
import { PageDriver } from '../../../../shared/testing/page-driver';
import { CourseDetailsPage } from './course-details.component';

const ANA: ProfessorOption = {
  id: 'doc-1',
  fullName: 'Ana Souza',
  registrationNumber: 'M-100',
  centerName: 'Escola de Engenharias',
};

describe('CourseDetailsPage', () => {
  let http: HttpTestingController;
  let page: PageDriver<CourseDetailsPage>;
  let confirmations: ConfirmationOptions[];
  let confirmAnswer: boolean;

  beforeEach(async () => {
    confirmations = [];
    confirmAnswer = true;

    await TestBed.configureTestingModule({
      imports: [CourseDetailsPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 'curso-1' }) } },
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
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    page = new PageDriver(TestBed.createComponent(CourseDetailsPage));
    page.fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
  });

  function searchPause(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 350));
  }

  async function load(value = course()): Promise<void> {
    http.expectOne('/api/courses/curso-1').flush(value);
    await page.settle();
  }

  async function choose(professor: ProfessorOption): Promise<void> {
    page.fixture.componentInstance['selectProfessor']({
      option: { value: professor },
    } as MatAutocompleteSelectedEvent);
    await page.settle();
  }

  it('should show the data of the course and link to its center', async () => {
    await load();

    expect(page.element.querySelector('h1')?.textContent).toContain('ESW');
    expect(page.text).toContain('Engenharia de Software');
    expect(page.text).toContain('Matutino');
    expect(page.text).toContain('05/10/2026');
    expect(page.button('Escola de Engenharias').getAttribute('href')).toBe(
      '/academic/centros/ca-1',
    );
  });

  it('should search active professors of the course center, after a pause', async () => {
    await load();

    await page.type('input[matInput]', 'An');
    await searchPause();

    const request = http.expectOne((candidate) => candidate.url === '/api/professors');

    expect(request.request.params.get('centerId')).toBe('ca-1');
    expect(request.request.params.get('status')).toBe('ACTIVE');
    request.flush(pageOf([ANA]));
  });

  it('should set the chosen professor as coordinator (RF014)', async () => {
    await load();
    await choose(ANA);
    await page.click('Definir coordenador');

    const request = http.expectOne('/api/courses/curso-1/coordinator');

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ professorId: 'doc-1' });

    const coordinator = {
      id: 'c-1',
      professorId: 'doc-1',
      professorName: 'Ana Souza',
      startedAt: '2026-10-12',
      endedAt: null,
    };
    request.flush(course({ currentCoordinator: coordinator, coordinatorHistory: [coordinator] }));
    await page.settle();

    expect(page.text).toContain('Coordenador definido.');
    expect(page.rows()[0]).toContain('Ana Souza');
  });

  it('should show the refusal of the back-end next to the field', async () => {
    await load();
    await choose(ANA);
    await page.click('Definir coordenador');

    http
      .expectOne('/api/courses/curso-1/coordinator')
      .flush(apiErrorBody(422, 'O docente não pertence ao CA do curso.'), {
        status: 422,
        statusText: 'Unprocessable Entity',
      });
    await page.settle();

    expect(page.errors()).toEqual(['O docente não pertence ao CA do curso.']);
  });

  it('should deactivate the course after confirmation (RF013)', async () => {
    await load();
    await page.click('Inativar curso');

    expect(confirmations[0].title).toBe('Inativar ESW?');

    const request = http.expectOne('/api/courses/curso-1/deactivate');

    expect(request.request.method).toBe('PATCH');
    request.flush(course({ status: 'INACTIVE' }));
    await page.settle();

    expect(page.text).toContain('Curso inativado.');
    expect(page.text).not.toContain('Definir coordenador');
  });

  it('should not deactivate when the confirmation is cancelled', async () => {
    confirmAnswer = false;
    await load();
    await page.click('Inativar curso');

    http.expectNone('/api/courses/curso-1/deactivate');
  });
});
