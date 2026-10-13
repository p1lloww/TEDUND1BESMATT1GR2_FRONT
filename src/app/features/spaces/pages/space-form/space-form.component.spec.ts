import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';

import { PageDriver } from '../../../../shared/testing/page-driver';
import { apiErrorBody, space } from '../../testing/spaces.fixtures';
import { SpaceForm } from './space-form.component';

describe('SpaceForm', () => {
  let http: HttpTestingController;
  let page: PageDriver<SpaceForm>;
  let navigations: unknown[][];

  async function setup(id: string | null): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [SpaceForm],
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

    page = new PageDriver(TestBed.createComponent(SpaceForm));
    page.fixture.detectChanges();
    await page.settle();
  }

  afterEach(() => {
    http.verify();
  });

  async function fill(): Promise<void> {
    await page.type('input[formControlName="acronym"]', ' LAB3 ');
    await page.type('input[formControlName="name"]', 'Laboratório de Informática 3');
    await page.type('input[formControlName="capacity"]', '30');
    await page.type('input[formControlName="location"]', 'Bloco B, 2º andar');
    await page.type('textarea[formControlName="description"]', 'Bancadas com 30 computadores.');
  }

  describe('cadastro', () => {
    beforeEach(async () => {
      await setup(null);
    });

    it('should send the space without the center and open it (RF025, RN015)', async () => {
      page.fixture.componentInstance['form'].controls.type.setValue('LABORATORY');
      await fill();
      await page.click('Cadastrar espaço');

      const request = http.expectOne('/api/spaces');

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({
        acronym: 'LAB3',
        name: 'Laboratório de Informática 3',
        type: 'LABORATORY',
        description: 'Bancadas com 30 computadores.',
        capacity: 30,
        location: 'Bloco B, 2º andar',
      });

      request.flush(space({ id: 'esp-9' }));
      await page.settle();

      expect(navigations).toEqual([['/spaces', 'esp-9']]);
    });

    it('should ask for the required fields before calling the back-end', async () => {
      await page.click('Cadastrar espaço');

      http.expectNone('/api/spaces');
      expect(page.errors()).toEqual([
        'Informe a sigla.',
        'Informe o nome.',
        'Escolha o tipo do espaço.',
        'Informe a capacidade.',
        'Informe a localização.',
      ]);
    });

    it('should show the back-end validation next to the field (RNF003)', async () => {
      page.fixture.componentInstance['form'].controls.type.setValue('LABORATORY');
      await fill();
      await page.click('Cadastrar espaço');

      http.expectOne('/api/spaces').flush(
        apiErrorBody(409, 'Já existe um espaço com esta sigla neste centro acadêmico.', [
          {
            field: 'acronym',
            message: 'Já existe um espaço com esta sigla neste centro acadêmico.',
          },
        ]),
        { status: 409, statusText: 'Conflict' },
      );
      await page.settle();

      expect(page.errors()).toEqual(['Já existe um espaço com esta sigla neste centro acadêmico.']);
      expect(page.element.querySelector('app-alert')).toBeNull();
      expect(navigations).toEqual([]);
    });

    it('should show at the top a refusal that is not of a field of the form', async () => {
      page.fixture.componentInstance['form'].controls.type.setValue('ROOM');
      await fill();
      await page.click('Cadastrar espaço');

      http.expectOne('/api/spaces').flush(
        apiErrorBody(422, 'O centro acadêmico não existe ou está inativo.', [
          {
            field: 'academicCenterId',
            message: 'O centro acadêmico não existe ou está inativo.',
          },
        ]),
        { status: 422, statusText: 'Unprocessable Entity' },
      );
      await page.settle();

      expect(page.element.querySelector('app-alert')?.textContent).toContain(
        'O centro acadêmico não existe ou está inativo.',
      );
    });
  });

  describe('edição', () => {
    beforeEach(async () => {
      await setup('esp-1');
      http.expectOne('/api/spaces/esp-1').flush(space());
      await page.settle();
    });

    it('should show the type as read-only (D29)', () => {
      expect(page.input('input[disabled]').value).toBe('Laboratório');
      expect(page.element.querySelector('mat-select')).toBeNull();
      expect(page.text).toContain('O tipo não pode ser alterado depois do cadastro.');
    });

    it('should save without sending the type (RF028, D29)', async () => {
      await page.type('input[formControlName="capacity"]', '25');
      await page.click('Salvar alterações');

      const request = http.expectOne('/api/spaces/esp-1');

      expect(request.request.method).toBe('PUT');
      expect(request.request.body).toEqual({
        acronym: 'LAB3',
        name: 'Laboratório de Informática 3',
        description: 'Bancadas com 30 computadores.',
        capacity: 25,
        location: 'Bloco B, 2º andar',
      });

      request.flush(space());
      await page.settle();

      expect(navigations).toEqual([['/spaces', 'esp-1']]);
    });
  });

  it('should show why the space could not be loaded for editing', async () => {
    await setup('esp-1');
    http
      .expectOne('/api/spaces/esp-1')
      .flush(apiErrorBody(404, 'Espaço não encontrado.'), { status: 404, statusText: 'Not Found' });
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'Espaço não encontrado.',
    );
    expect(page.element.querySelector('form')).toBeNull();
  });
});
