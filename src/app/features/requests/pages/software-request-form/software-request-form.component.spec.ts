import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';

import { PageDriver } from '../../../../shared/testing/page-driver';
import { CatalogSpace } from '../../models/software-request';
import { apiErrorBody, catalogSpace, softwareRequest } from '../../testing/requests.fixtures';
import { SoftwareRequestForm } from './software-request-form.component';

const SPACES: CatalogSpace[] = [
  catalogSpace(),
  catalogSpace({ id: 'sala-1', acronym: 'S201', name: 'Sala 201', computerLab: false }),
  catalogSpace({ id: 'lab-2', acronym: 'LAB5', name: 'Laboratório de Redes' }),
];

const UNPROCESSABLE = { status: 422, statusText: 'Unprocessable Entity' };

describe('SoftwareRequestForm', () => {
  let http: HttpTestingController;
  let page: PageDriver<SoftwareRequestForm>;
  let navigations: unknown[][];

  async function setup(id: string | null): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [SoftwareRequestForm],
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

    page = new PageDriver(TestBed.createComponent(SoftwareRequestForm));
    page.fixture.detectChanges();
  }

  afterEach(() => {
    http.verify();
  });

  function form() {
    return page.fixture.componentInstance['form'];
  }

  async function fillItem(index: number, name: string): Promise<void> {
    const item = `fieldset:nth-of-type(${index + 1})`;

    await page.type(`${item} input[formControlName="softwareName"]`, ` ${name} `);
    await page.type(`${item} input[formControlName="downloadUrl"]`, 'https://exemplo.org/download');
    form().controls.items.at(index).controls.licenseType.setValue('FREE');
    await page.type(`${item} textarea[formControlName="purpose"]`, 'Aulas práticas.');
  }

  describe('cadastro', () => {
    beforeEach(async () => {
      await setup(null);
      http.expectOne('/api/spaces/catalog').flush(SPACES);
      await page.settle();
    });

    it('should offer only the computer labs (RN025)', () => {
      const labels = page.fixture.componentInstance['labOptions']().map((lab) => lab.label);

      expect(labels).toEqual([
        'LAB3 · Laboratório de Informática 3',
        'LAB5 · Laboratório de Redes',
      ]);
    });

    it('should send the request with all its items and open it (RF044)', async () => {
      form().controls.computerLabId.setValue('lab-2');
      await fillItem(0, 'GNU Octave');
      await page.click('Adicionar software');
      await fillItem(1, 'Wireshark');
      await page.click('Enviar solicitação');

      const request = http.expectOne('/api/software-requests');

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({
        computerLabId: 'lab-2',
        items: [
          {
            softwareName: 'GNU Octave',
            downloadUrl: 'https://exemplo.org/download',
            licenseType: 'FREE',
            purpose: 'Aulas práticas.',
          },
          {
            softwareName: 'Wireshark',
            downloadUrl: 'https://exemplo.org/download',
            licenseType: 'FREE',
            purpose: 'Aulas práticas.',
          },
        ],
      });

      request.flush(softwareRequest({ id: 'sol-9' }));
      await page.settle();

      expect(navigations).toEqual([['/requests/software', 'sol-9']]);
    });

    it('should remove an item, keeping at least one', async () => {
      expect(page.text).not.toContain('Remover');

      await page.click('Adicionar software');
      expect(page.element.querySelectorAll('fieldset')).toHaveLength(2);

      await fillItem(1, 'Wireshark');
      await page.click('Remover');

      expect(page.element.querySelectorAll('fieldset')).toHaveLength(1);
      expect(form().controls.items.at(0).controls.softwareName.value).toBe(' Wireshark ');
      expect(page.text).not.toContain('Remover');
    });

    it('should ask for the required fields before calling the back-end', async () => {
      await page.click('Enviar solicitação');

      http.expectNone('/api/software-requests');
      expect(page.errors()).toEqual([
        'Escolha o laboratório.',
        'Informe o nome do software.',
        'Escolha o tipo do software.',
        'Informe a URL de download.',
        'Informe o objetivo do uso.',
      ]);
    });

    it('should show the back-end validation next to the field of the right item', async () => {
      form().controls.computerLabId.setValue('lab-1');
      await fillItem(0, 'GNU Octave');
      await page.click('Adicionar software');
      await fillItem(1, 'Wireshark');
      await page.click('Enviar solicitação');

      http
        .expectOne('/api/software-requests')
        .flush(
          apiErrorBody(400, 'Há campos inválidos na requisição.', [
            { field: 'items[1].downloadUrl', message: 'Tamanho máximo de 500 caracteres.' },
          ]),
          { status: 400, statusText: 'Bad Request' },
        );
      await page.settle();

      const second = page.element.querySelectorAll('fieldset')[1];

      expect(second.querySelector('mat-error')?.textContent).toContain(
        'Tamanho máximo de 500 caracteres.',
      );
      expect(page.errors()).toHaveLength(1);
      expect(page.element.querySelector('app-alert')).toBeNull();
    });

    it('should show at the top an item rule that comes without the position', async () => {
      form().controls.computerLabId.setValue('lab-1');
      await fillItem(0, 'GNU Octave');
      await page.click('Enviar solicitação');

      http.expectOne('/api/software-requests').flush(
        apiErrorBody(422, 'Informe uma URL de download válida (http ou https).', [
          {
            field: 'downloadUrl',
            message: 'Informe uma URL de download válida (http ou https).',
          },
        ]),
        UNPROCESSABLE,
      );
      await page.settle();

      expect(page.element.querySelector('app-alert')?.textContent).toContain(
        'Informe uma URL de download válida (http ou https).',
      );
      expect(navigations).toEqual([]);
    });

    it('should show next to the lab why the back-end refused it (RN025)', async () => {
      form().controls.computerLabId.setValue('lab-1');
      await fillItem(0, 'GNU Octave');
      await page.click('Enviar solicitação');

      http.expectOne('/api/software-requests').flush(
        apiErrorBody(422, 'O laboratório está inativo e não pode receber solicitações.', [
          {
            field: 'computerLabId',
            message: 'O laboratório está inativo e não pode receber solicitações.',
          },
        ]),
        UNPROCESSABLE,
      );
      await page.settle();

      expect(page.errors()).toEqual([
        'O laboratório está inativo e não pode receber solicitações.',
      ]);
    });
  });

  it('should say when the institution has no computer lab to choose', async () => {
    await setup(null);
    http.expectOne('/api/spaces/catalog').flush([SPACES[1]]);
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'Não há laboratório de informática ativo na sua IES',
    );
    expect(page.element.querySelector('form')).toBeNull();
  });

  it('should show why the form could not be loaded', async () => {
    await setup(null);
    http
      .expectOne('/api/spaces/catalog')
      .flush(apiErrorBody(422, 'Sua conta não tem docente ativo vinculado.'), UNPROCESSABLE);
    await page.settle();

    expect(page.element.querySelector('app-alert')?.textContent).toContain(
      'Sua conta não tem docente ativo vinculado.',
    );
  });

  describe('edição', () => {
    async function load(request = softwareRequest(), spaces = SPACES): Promise<void> {
      await setup('sol-1');
      http.expectOne('/api/spaces/catalog').flush(spaces);
      http.expectOne('/api/software-requests/sol-1').flush(request);
      await page.settle();
    }

    it('should start with the lab and the items of the request', async () => {
      await load(
        softwareRequest({
          items: [
            ...softwareRequest().items,
            {
              id: 'item-2',
              softwareName: 'Wireshark',
              downloadUrl: 'https://www.wireshark.org/download.html',
              licenseType: 'FREE',
              purpose: 'Aulas de redes.',
            },
          ],
        }),
      );

      expect(form().controls.computerLabId.value).toBe('lab-1');
      expect(page.element.querySelectorAll('fieldset')).toHaveLength(2);
      expect(
        page.input('fieldset:nth-of-type(2) input[formControlName="softwareName"]').value,
      ).toBe('Wireshark');
    });

    it('should save the changed lab and items (RF045)', async () => {
      await load();

      form().controls.computerLabId.setValue('lab-2');
      await page.type('textarea[formControlName="purpose"]', 'Aulas de Arquitetura de Software.');
      await page.click('Salvar alterações');

      const request = http.expectOne('/api/software-requests/sol-1');

      expect(request.request.method).toBe('PUT');
      expect(request.request.body).toEqual({
        computerLabId: 'lab-2',
        items: [
          {
            softwareName: 'IntelliJ IDEA',
            downloadUrl: 'https://www.jetbrains.com/idea/download',
            licenseType: 'PROPRIETARY',
            purpose: 'Aulas de Arquitetura de Software.',
          },
        ],
      });

      request.flush(softwareRequest());
      await page.settle();

      expect(navigations).toEqual([['/requests/software', 'sol-1']]);
    });

    it('should keep the lab of the request as an option when it left the catalog', async () => {
      await load(softwareRequest({ computerLabId: 'lab-inativo' }));

      expect(page.fixture.componentInstance['labOptions']()[0]).toEqual({
        id: 'lab-inativo',
        label: 'Laboratório indisponível',
      });
      expect(form().controls.computerLabId.value).toBe('lab-inativo');
    });

    it('should not offer the form for a request that is no longer pending (RN022)', async () => {
      await load(softwareRequest({ status: 'APPROVED', statusLabel: 'Aprovada' }));

      expect(page.element.querySelector('app-alert')?.textContent).toContain(
        'Só é possível editar uma solicitação Pendente. Esta está "Aprovada".',
      );
      expect(page.element.querySelector('form')).toBeNull();
    });

    it('should show why the back-end refused the change', async () => {
      await load();
      await page.click('Salvar alterações');

      http.expectOne('/api/software-requests/sol-1').flush(
        apiErrorBody(422, 'Só é possível editar ou cancelar uma solicitação Pendente.', [
          {
            field: 'status',
            message: 'Só é possível editar ou cancelar uma solicitação Pendente.',
          },
        ]),
        UNPROCESSABLE,
      );
      await page.settle();

      expect(page.element.querySelector('app-alert')?.textContent).toContain(
        'Só é possível editar ou cancelar uma solicitação Pendente.',
      );
    });
  });
});
