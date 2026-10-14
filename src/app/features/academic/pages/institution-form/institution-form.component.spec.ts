import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';

import { apiErrorBody, institutionDetails } from '../../testing/academic.fixtures';
import { PageDriver } from '../../../../shared/testing/page-driver';
import { InstitutionForm } from './institution-form.component';

describe('InstitutionForm', () => {
  let http: HttpTestingController;
  let page: PageDriver<InstitutionForm>;
  let navigations: unknown[][];

  async function setup(id: string | null): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [InstitutionForm],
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

    page = new PageDriver(TestBed.createComponent(InstitutionForm));
    page.fixture.detectChanges();
    await page.settle();
  }

  afterEach(() => {
    http.verify();
  });

  async function fill(): Promise<void> {
    await page.type('input[formControlName="acronym"]', ' UCSAL ');
    await page.type('input[formControlName="name"]', 'Universidade Católica do Salvador');
    await page.type('input[formControlName="centralEmail"]', 'contato@ucsal.br');
    await page.type('input[formControlName="centralPhone"]', '(71) 3203-8800');
  }

  describe('cadastro', () => {
    beforeEach(() => setup(null));

    it('should send the data with the phone in digits and open the new institution', async () => {
      await fill();
      await page.type('input[formControlName="rectorName"]', 'Maria Souza');
      await page.click('Cadastrar IES');

      const request = http.expectOne('/api/institutions');

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({
        acronym: 'UCSAL',
        name: 'Universidade Católica do Salvador',
        centralEmail: 'contato@ucsal.br',
        centralPhone: '7132038800',
        rectorName: 'Maria Souza',
      });

      request.flush(institutionDetails({ id: 'ies-9' }));
      await page.settle();

      expect(navigations).toEqual([['/academic/institutions', 'ies-9']]);
    });

    it('should leave the rector out when it was not informed', async () => {
      await fill();
      await page.click('Cadastrar IES');

      const request = http.expectOne('/api/institutions');

      expect('rectorName' in request.request.body).toBe(false);
      request.flush(institutionDetails());
    });

    it('should not call the back-end while a required field is empty', async () => {
      await page.click('Cadastrar IES');

      http.expectNone('/api/institutions');
      expect(page.errors()).toEqual([
        'Informe a sigla.',
        'Informe o nome.',
        'Informe o e-mail central.',
        'Informe o telefone central.',
      ]);
    });

    it('should show the back-end validation next to the field (RNF003)', async () => {
      await fill();
      await page.click('Cadastrar IES');

      http
        .expectOne('/api/institutions')
        .flush(
          apiErrorBody(409, 'Já existe uma IES com esta sigla.', [
            { field: 'acronym', message: 'Já existe uma IES com esta sigla.' },
          ]),
          { status: 409, statusText: 'Conflict' },
        );
      await page.settle();

      expect(page.errors()).toEqual(['Já existe uma IES com esta sigla.']);
      expect(page.element.querySelector('app-alert')).toBeNull();
      expect(navigations).toEqual([]);
    });

    it('should show a refusal that is not about a field at the top of the form', async () => {
      await fill();
      await page.click('Cadastrar IES');

      http
        .expectOne('/api/institutions')
        .flush(apiErrorBody(500, 'Erro interno.'), { status: 500, statusText: 'Server Error' });
      await page.settle();

      expect(page.element.querySelector('app-alert')?.textContent).toContain('Erro interno.');
    });
  });

  describe('edição', () => {
    beforeEach(async () => {
      await setup('ies-1');
      http.expectOne('/api/institutions/ies-1').flush(institutionDetails());
      await page.settle();
    });

    it('should start with the current data and without the rector field', () => {
      expect(page.input('input[formControlName="acronym"]').value).toBe('UCSAL');
      expect(page.input('input[formControlName="centralPhone"]').value).toBe('(71) 3203-8800');
      expect(page.element.querySelector('input[formControlName="rectorName"]')).toBeNull();
    });

    it('should save the changes and go back to the page of the institution', async () => {
      await page.type('input[formControlName="name"]', 'UCSal');
      await page.click('Salvar alterações');

      const request = http.expectOne('/api/institutions/ies-1');

      expect(request.request.method).toBe('PUT');
      expect(request.request.body).toEqual({
        acronym: 'UCSAL',
        name: 'UCSal',
        centralEmail: 'contato@ucsal.br',
        centralPhone: '7132038800',
      });

      request.flush(institutionDetails());
      await page.settle();

      expect(navigations).toEqual([['/academic/institutions', 'ies-1']]);
    });
  });

  it('should say when the institution to edit cannot be loaded', async () => {
    await setup('ies-404');
    http
      .expectOne('/api/institutions/ies-404')
      .flush(apiErrorBody(404, 'IES não encontrada.'), { status: 404, statusText: 'Not Found' });
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain('IES não encontrada.');
    expect(page.element.querySelector('form')).toBeNull();
  });
});
