import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';

import {
  academicCenter,
  apiErrorBody,
  course,
  pageOf,
  shift,
} from '../../testing/academic.fixtures';
import { PageDriver } from '../../../../shared/testing/page-driver';
import { CourseForm } from './course-form.component';

describe('CourseForm', () => {
  let http: HttpTestingController;
  let page: PageDriver<CourseForm>;
  let navigations: unknown[][];

  async function setup(id: string | null): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [CourseForm],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(id ? { id } : {}) } },
        },
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    navigations = [];
    vi.spyOn(TestBed.inject(Router), 'navigate').mockImplementation((commands) => {
      navigations.push([...commands]);
      return Promise.resolve(true);
    });

    page = new PageDriver(TestBed.createComponent(CourseForm));
    page.fixture.detectChanges();
    await page.settle();
  }

  afterEach(() => {
    http.verify();
  });

  function expectShifts() {
    return http.expectOne((candidate) => candidate.url === '/api/shifts');
  }

  describe('cadastro', () => {
    beforeEach(async () => {
      await setup(null);

      const centers = http.expectOne((candidate) => candidate.url === '/api/academic-centers');

      // Só CA ativo pode receber curso novo; quem recusa os demais é o back-end.
      expect(centers.request.params.get('status')).toBe('ACTIVE');
      centers.flush(pageOf([academicCenter()]));
      expectShifts().flush([shift(), shift({ id: 'turno-3', name: 'Noturno' })]);
      await page.settle();
    });

    it('should send the course with the center and the shifts and open it (RF012)', async () => {
      const controls = page.fixture.componentInstance['form'].controls;
      controls.centerId.setValue('ca-1');
      controls.shiftIds.setValue(['turno-1', 'turno-3']);
      await page.type('input[formControlName="acronym"]', ' ESW ');
      await page.type('input[formControlName="description"]', 'Engenharia de Software');
      await page.click('Cadastrar curso');

      const request = http.expectOne('/api/courses');

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({
        centerId: 'ca-1',
        acronym: 'ESW',
        description: 'Engenharia de Software',
        shiftIds: ['turno-1', 'turno-3'],
      });

      request.flush(course({ id: 'curso-9' }));
      await page.settle();

      expect(navigations).toEqual([['/academic/courses', 'curso-9']]);
    });

    it('should point the missing fields before calling the back-end', async () => {
      await page.click('Cadastrar curso');

      expect(page.errors()).toEqual([
        'Escolha o CA.',
        'Informe a sigla.',
        'Informe o nome do curso.',
        'Escolha ao menos um turno.',
      ]);
      http.expectNone('/api/courses');
    });

    it('should show the field errors of the back-end', async () => {
      const controls = page.fixture.componentInstance['form'].controls;
      controls.centerId.setValue('ca-1');
      controls.shiftIds.setValue(['turno-1']);
      await page.type('input[formControlName="acronym"]', 'ESW');
      await page.type('input[formControlName="description"]', 'Engenharia de Software');
      await page.click('Cadastrar curso');

      http
        .expectOne('/api/courses')
        .flush(
          apiErrorBody(409, 'Dados inválidos.', [
            { field: 'acronym', message: 'Já existe um curso com esta sigla no CA.' },
          ]),
          { status: 409, statusText: 'Conflict' },
        );
      await page.settle();

      expect(page.errors()).toEqual(['Já existe um curso com esta sigla no CA.']);
    });
  });

  describe('edição', () => {
    beforeEach(async () => {
      await setup('curso-1');

      http
        .expectOne('/api/courses/curso-1')
        .flush(
          course({ shifts: [shift({ id: 'turno-9', name: 'Vespertino', status: 'INACTIVE' })] }),
        );
      expectShifts().flush([shift()]);
      await page.settle();
    });

    it('should fill the form and show the center only for reading', () => {
      expect(page.input('input[formControlName="acronym"]').value).toBe('ESW');
      expect(page.input('input[disabled]').value).toBe('Escola de Engenharias');
      expect(page.element.querySelector('mat-select[formControlName="centerId"]')).toBeNull();
      // O turno inativado que o curso já oferta continua na lista, para não ser perdido.
      expect(page.fixture.componentInstance['shiftOptions']().map((s) => s.id)).toEqual([
        'turno-1',
        'turno-9',
      ]);
    });

    it('should save without the center and open the course (RF013)', async () => {
      await page.type('input[formControlName="description"]', 'Eng. de Software');
      await page.click('Salvar alterações');

      const request = http.expectOne('/api/courses/curso-1');

      expect(request.request.method).toBe('PUT');
      expect(request.request.body).toEqual({
        acronym: 'ESW',
        description: 'Eng. de Software',
        shiftIds: ['turno-9'],
      });
      request.flush(course());
      await page.settle();

      expect(navigations).toEqual([['/academic/courses', 'curso-1']]);
    });
  });
});
