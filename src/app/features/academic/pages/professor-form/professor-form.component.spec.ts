import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';

import {
  academicCenter,
  apiErrorBody,
  createdProfessor,
  pageOf,
  professor,
} from '../../testing/academic.fixtures';
import { PageDriver } from '../../../../shared/testing/page-driver';
import { ProfessorForm } from './professor-form.component';

describe('ProfessorForm', () => {
  let http: HttpTestingController;
  let page: PageDriver<ProfessorForm>;
  let navigations: unknown[][];

  async function setup(id: string | null): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [ProfessorForm],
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

    page = new PageDriver(TestBed.createComponent(ProfessorForm));
    page.fixture.detectChanges();
    await page.settle();
  }

  afterEach(() => {
    http.verify();
  });

  async function fill(): Promise<void> {
    await page.type('input[formControlName="registrationNumber"]', ' M-100 ');
    await page.type('input[formControlName="fullName"]', ' Ana Souza ');
    await page.type('input[formControlName="email"]', 'ana@ucsal.br');
    await page.type('input[formControlName="phone"]', '(71) 99999-0000');
  }

  describe('cadastro', () => {
    beforeEach(async () => {
      await setup(null);

      const centers = http.expectOne((candidate) => candidate.url === '/api/academic-centers');

      expect(centers.request.params.get('status')).toBe('ACTIVE');
      centers.flush(pageOf([academicCenter()]));
      await page.settle();
    });

    async function register(): Promise<void> {
      page.fixture.componentInstance['form'].controls.centerId.setValue('ca-1');
      await fill();
      await page.click('Cadastrar docente');
    }

    it('should send the professor and tell where the invitation went, with no password (RF015, D25)', async () => {
      await register();

      const request = http.expectOne('/api/professors');

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({
        centerId: 'ca-1',
        registrationNumber: 'M-100',
        fullName: 'Ana Souza',
        email: 'ana@ucsal.br',
        phone: '71999990000',
      });

      request.flush(createdProfessor());
      await page.settle();

      expect(page.text).toContain('O convite para definir a senha foi enviado para ana@ucsal.br.');
      expect(page.text.toLowerCase()).not.toContain('senha provisória');
      expect(page.button('Abrir docente').getAttribute('href')).toBe('/academic/professors/doc-1');
      expect(navigations).toEqual([]);
    });

    it('should warn when the invitation e-mail did not go out', async () => {
      await register();

      http.expectOne('/api/professors').flush(createdProfessor({ emailSent: false }));
      await page.settle();

      expect(page.text).toContain('o e-mail do convite não saiu');
      expect(page.text).toContain('Reenvie o convite pela página do docente.');
    });

    it('should clear the form for another professor, keeping the center', async () => {
      await register();
      http.expectOne('/api/professors').flush(createdProfessor());
      await page.settle();

      await page.click('Cadastrar outro docente');

      const form = page.fixture.componentInstance['form'];

      expect(form.controls.centerId.value).toBe('ca-1');
      expect(form.controls.fullName.value).toBe('');
      expect(page.input('input[formControlName="fullName"]').value).toBe('');
    });

    it('should point the missing fields before calling the back-end', async () => {
      await page.click('Cadastrar docente');

      expect(page.errors()).toEqual([
        'Escolha o CA.',
        'Informe a matrícula.',
        'Informe o nome completo.',
        'Informe o e-mail de contato.',
        'Informe o telefone.',
      ]);
      http.expectNone('/api/professors');
    });

    it('should show the field errors of the back-end', async () => {
      await register();

      http
        .expectOne('/api/professors')
        .flush(
          apiErrorBody(409, 'Dados inválidos.', [
            { field: 'email', message: 'Já existe uma conta com este e-mail.' },
          ]),
          { status: 409, statusText: 'Conflict' },
        );
      await page.settle();

      expect(page.errors()).toEqual(['Já existe uma conta com este e-mail.']);
    });
  });

  describe('edição', () => {
    beforeEach(async () => {
      await setup('doc-1');

      http.expectOne('/api/professors/doc-1').flush(professor());
      await page.settle();
    });

    it('should fill the form and show the center only for reading (D30)', () => {
      expect(page.input('input[formControlName="fullName"]').value).toBe('Ana Souza');
      expect(page.input('input[disabled]').value).toBe('Escola de Engenharias');
      expect(page.element.querySelector('mat-select[formControlName="centerId"]')).toBeNull();
    });

    it('should save without the center and open the professor (RF016)', async () => {
      await page.type('input[formControlName="fullName"]', 'Ana Souza Lima');
      await page.click('Salvar alterações');

      const request = http.expectOne('/api/professors/doc-1');

      expect(request.request.method).toBe('PUT');
      expect(request.request.body).toEqual({
        registrationNumber: 'M-100',
        fullName: 'Ana Souza Lima',
        email: 'ana@ucsal.br',
        phone: '71999990000',
      });
      request.flush(professor());
      await page.settle();

      expect(navigations).toEqual([['/academic/professors', 'doc-1']]);
    });
  });
});
