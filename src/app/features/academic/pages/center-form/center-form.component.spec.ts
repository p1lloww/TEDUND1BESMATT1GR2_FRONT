import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';

import {
  academicCenter,
  apiErrorBody,
  institutionSummary,
  pageOf,
} from '../../testing/academic.fixtures';
import { PageDriver } from '../../../../shared/testing/page-driver';
import { CenterForm } from './center-form.component';

describe('CenterForm', () => {
  let http: HttpTestingController;
  let page: PageDriver<CenterForm>;
  let navigations: unknown[][];

  async function setup(id: string | null): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [CenterForm],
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

    page = new PageDriver(TestBed.createComponent(CenterForm));
    page.fixture.detectChanges();
    await page.settle();
  }

  afterEach(() => {
    http.verify();
  });

  async function fill(): Promise<void> {
    await page.type('input[formControlName="name"]', ' Escola de Engenharias ');
    await page.type('input[formControlName="centralEmail"]', 'engenharias@ucsal.br');
    await page.type('input[formControlName="centralPhone"]', '(71) 98888-7777');
  }

  describe('cadastro', () => {
    beforeEach(async () => {
      await setup(null);

      const request = http.expectOne((candidate) => candidate.url === '/api/institutions');

      // Só IES ativa pode receber um CA novo; quem recusa as demais é o back-end.
      expect(request.request.params.get('status')).toBe('ACTIVE');
      request.flush(pageOf([institutionSummary()]));
      await page.settle();
    });

    it('should send the center with the chosen institution and open it (RF009)', async () => {
      page.fixture.componentInstance['form'].controls.institutionId.setValue('ies-1');
      await fill();
      await page.click('Cadastrar CA');

      const request = http.expectOne('/api/academic-centers');

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({
        institutionId: 'ies-1',
        name: 'Escola de Engenharias',
        centralEmail: 'engenharias@ucsal.br',
        centralPhone: '71988887777',
      });

      request.flush(academicCenter({ id: 'ca-9' }));
      await page.settle();

      expect(navigations).toEqual([['/academic/centers', 'ca-9']]);
    });

    it('should ask for the institution before calling the back-end', async () => {
      await fill();
      await page.click('Cadastrar CA');

      http.expectNone('/api/academic-centers');
      expect(page.errors()).toEqual(['Escolha a IES.']);
    });

    it('should show the back-end validation next to the field (RNF003)', async () => {
      page.fixture.componentInstance['form'].controls.institutionId.setValue('ies-1');
      await fill();
      await page.click('Cadastrar CA');

      http
        .expectOne('/api/academic-centers')
        .flush(
          apiErrorBody(409, 'Já existe um CA com este nome nesta IES.', [
            { field: 'name', message: 'Já existe um CA com este nome nesta IES.' },
          ]),
          { status: 409, statusText: 'Conflict' },
        );
      await page.settle();

      expect(page.errors()).toEqual(['Já existe um CA com este nome nesta IES.']);
      expect(navigations).toEqual([]);
    });
  });

  describe('edição', () => {
    beforeEach(async () => {
      await setup('ca-1');
      http.expectOne('/api/academic-centers/ca-1').flush(academicCenter());
      await page.settle();
    });

    it('should show the institution as read-only (D27)', () => {
      const institution = page.input('input[disabled]');

      expect(institution.value).toBe('UCSAL');
      expect(page.element.querySelector('mat-select')).toBeNull();
      expect(page.text).toContain('A IES não pode ser alterada depois do cadastro.');
    });

    it('should save without sending the institution (RF010, D27)', async () => {
      await page.type('input[formControlName="name"]', 'Escola de Engenharias e Ciências Exatas');
      await page.click('Salvar alterações');

      const request = http.expectOne('/api/academic-centers/ca-1');

      expect(request.request.method).toBe('PUT');
      expect(request.request.body).toEqual({
        name: 'Escola de Engenharias e Ciências Exatas',
        centralEmail: 'engenharias@ucsal.br',
        centralPhone: '71988887777',
      });

      request.flush(academicCenter());
      await page.settle();

      expect(navigations).toEqual([['/academic/centers', 'ca-1']]);
    });
  });
});
