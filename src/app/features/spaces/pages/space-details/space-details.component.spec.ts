import { registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import localePt from '@angular/common/locales/pt';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, of } from 'rxjs';

import { ConfirmationOptions } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { Confirmation } from '../../../../shared/components/confirmation-dialog/confirmation.service';
import { PromptOptions } from '../../../../shared/components/prompt-dialog/prompt-dialog.component';
import { Prompt } from '../../../../shared/components/prompt-dialog/prompt.service';
import { PageDriver } from '../../../../shared/testing/page-driver';
import { SoftwareEditor } from '../../components/software-dialog/software-editor.service';
import { InstalledSoftware } from '../../models/space';
import {
  affectedReservation,
  apiErrorBody,
  computerLab,
  computerType,
  installedSoftware,
  space,
} from '../../testing/spaces.fixtures';
import { SpaceDetailsPage } from './space-details.component';

const NOT_A_COMPUTER_LAB = { status: 404, statusText: 'Not Found' };
const TYPES = [computerType(), computerType({ id: 'tipo-2', name: 'Notebook' })];

describe('SpaceDetailsPage', () => {
  let http: HttpTestingController;
  let page: PageDriver<SpaceDetailsPage>;
  let prompts: PromptOptions<unknown>[];
  /** O motivo que a pessoa digita; null quando ela desiste no diálogo do motivo. */
  let typedReason: string | null;
  let confirmations: ConfirmationOptions[];
  let confirmAnswer: boolean;
  let editorCalls: { labId: string; software?: InstalledSoftware }[];
  let editorAnswer: InstalledSoftware | undefined;

  beforeAll(() => {
    // A data de registro do software é um instante; a pipe o formata com o locale pt-BR.
    registerLocaleData(localePt);
  });

  beforeEach(async () => {
    prompts = [];
    typedReason = 'Manutenção do ar-condicionado';
    confirmations = [];
    confirmAnswer = true;
    editorCalls = [];
    editorAnswer = installedSoftware();

    await TestBed.configureTestingModule({
      imports: [SpaceDetailsPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 'esp-1' }) } },
        },
        {
          provide: Prompt,
          useValue: {
            // Como o diálogo real: grava com o valor digitado e emite o que a gravação devolveu.
            ask: (options: PromptOptions<unknown>): Observable<unknown> => {
              prompts.push(options);
              return typedReason === null ? of(undefined) : options.submit(typedReason);
            },
          },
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
        {
          provide: SoftwareEditor,
          useValue: {
            open: (labId: string, software?: InstalledSoftware) => {
              editorCalls.push({ labId, software });
              return of(editorAnswer);
            },
          },
        },
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    page = new PageDriver(TestBed.createComponent(SpaceDetailsPage));
    page.fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
  });

  function expectTypes() {
    return http.expectOne((candidate) => candidate.url === '/api/computer-types');
  }

  /** Sala ou auditório: só os dados do espaço são pedidos. */
  async function loadRoom(overrides = {}): Promise<void> {
    http.expectOne('/api/spaces/esp-1').flush(space({ type: 'ROOM', ...overrides }));
    await page.settle();
  }

  /** Laboratório ativo que ainda não é de informática. */
  async function loadPlainLab(): Promise<void> {
    http.expectOne('/api/spaces/esp-1').flush(space());
    http
      .expectOne('/api/spaces/esp-1/computer-lab')
      .flush(apiErrorBody(404, 'O espaço não é laboratório de informática.'), NOT_A_COMPUTER_LAB);
    expectTypes().flush(TYPES);
    await page.settle();
  }

  /** Laboratório de informática ativo, com os softwares. */
  async function loadComputerLab(software = [installedSoftware()]): Promise<void> {
    http.expectOne('/api/spaces/esp-1').flush(space());
    http.expectOne('/api/spaces/esp-1/computer-lab').flush(computerLab());
    expectTypes().flush(TYPES);
    http.expectOne('/api/spaces/esp-1/software').flush(software);
    await page.settle();
  }

  function deactivations() {
    return http.match('/api/spaces/esp-1/deactivate');
  }

  describe('dados', () => {
    it('should show the data of the space', async () => {
      await loadRoom();

      expect(page.element.querySelector('h1')?.textContent).toContain('LAB3');
      expect(page.text).toContain('Laboratório de Informática 3');
      expect(page.text).toContain('Disponível');
      expect(page.text).toContain('Sala');
      expect(page.text).toContain('30 pessoas');
      expect(page.text).toContain('Bloco B, 2º andar');
      expect(page.text).toContain('10/10/2026');
      expect(page.button('Editar dados')).toBeTruthy();
    });

    it('should not show the computer lab data of a room or auditorium (RF026)', async () => {
      await loadRoom();

      expect(page.text).not.toContain('Laboratório de informática');
      expect(page.text).not.toContain('Softwares instalados');
    });

    it('should show the reason of an inactive space and no way to deactivate it again', async () => {
      await loadRoom({ status: 'INACTIVE', inactivationReason: 'Reforma do bloco' });

      expect(page.text).toContain('Inativo');
      expect(page.text).toContain('Reforma do bloco');
      expect(page.text).not.toContain('Inativar espaço');
    });

    it('should show why the space could not be loaded', async () => {
      http.expectOne('/api/spaces/esp-1').flush(apiErrorBody(404, 'Espaço não encontrado.'), {
        status: 404,
        statusText: 'Not Found',
      });
      await page.settle();

      expect(page.element.querySelector('app-alert')?.textContent).toContain(
        'Espaço não encontrado.',
      );
    });
  });

  describe('inativação (RF029, D10, D38)', () => {
    it('should ask the reason, show the affected reservations and only then deactivate', async () => {
      await loadRoom();

      await page.click('Inativar espaço');

      expect(prompts[0].field).toBe('reason');
      expect(prompts[0].multiline).toBe(true);

      const [preview] = deactivations();

      expect(preview.request.body).toEqual({
        reason: 'Manutenção do ar-condicionado',
        confirmed: false,
      });
      preview.flush({
        deactivated: false,
        space: space({ type: 'ROOM' }),
        affectedReservations: [
          affectedReservation(),
          affectedReservation({ reservationId: 'res-2', usageDate: '2026-10-21' }),
        ],
      });
      await page.settle();

      expect(confirmations[0].title).toBe('Inativar Laboratório de Informática 3?');
      expect(confirmations[0].message).toContain('2 reservas aprovadas');
      expect(confirmations[0].details).toEqual([
        '20/10/2026, 19:00 às 21:00, Maria Souza',
        '21/10/2026, 19:00 às 21:00, Maria Souza',
      ]);

      const [confirmed] = deactivations();

      expect(confirmed.request.body).toEqual({
        reason: 'Manutenção do ar-condicionado',
        confirmed: true,
      });
      confirmed.flush({
        deactivated: true,
        space: space({
          type: 'ROOM',
          status: 'INACTIVE',
          inactivationReason: 'Manutenção do ar-condicionado',
        }),
        affectedReservations: [affectedReservation()],
      });
      await page.settle();

      expect(page.text).toContain('Espaço inativado. 1 reserva aprovada neste espaço continua');
      expect(page.text).toContain('Manutenção do ar-condicionado');
      expect(page.text).not.toContain('Inativar espaço');
    });

    it('should ask the confirmation even without affected reservations (RNF004)', async () => {
      await loadRoom();

      await page.click('Inativar espaço');
      deactivations()[0].flush({
        deactivated: false,
        space: space({ type: 'ROOM' }),
        affectedReservations: [],
      });
      await page.settle();

      expect(confirmations[0].message).toContain('Nenhuma reserva aprovada');
      expect(confirmations[0].details).toEqual([]);

      deactivations()[0].flush({
        deactivated: true,
        space: space({ type: 'ROOM', status: 'INACTIVE', inactivationReason: 'Manutenção' }),
        affectedReservations: [],
      });
      await page.settle();

      expect(page.element.querySelector('app-alert')?.textContent?.trim()).toBe(
        'Espaço inativado.',
      );
    });

    it('should describe a reservation without the name of the requester', async () => {
      await loadRoom();

      await page.click('Inativar espaço');
      deactivations()[0].flush({
        deactivated: false,
        space: space({ type: 'ROOM' }),
        affectedReservations: [affectedReservation({ requesterName: null })],
      });
      await page.settle();

      expect(confirmations[0].message).toContain('1 reserva aprovada');
      expect(confirmations[0].details).toEqual(['20/10/2026, 19:00 às 21:00']);
      deactivations()[0].flush({
        deactivated: true,
        space: space({ type: 'ROOM', status: 'INACTIVE' }),
        affectedReservations: [],
      });
    });

    it('should not deactivate when the person gives up at the confirmation', async () => {
      confirmAnswer = false;
      await loadRoom();

      await page.click('Inativar espaço');
      deactivations()[0].flush({
        deactivated: false,
        space: space({ type: 'ROOM' }),
        affectedReservations: [affectedReservation()],
      });
      await page.settle();

      expect(confirmations).toHaveLength(1);
      expect(deactivations()).toEqual([]);
      expect(page.text).toContain('Inativar espaço');
    });

    it('should not call the back-end when the person gives up at the reason', async () => {
      typedReason = null;
      await loadRoom();

      await page.click('Inativar espaço');

      expect(deactivations()).toEqual([]);
      expect(confirmations).toEqual([]);
    });

    it('should show why the back-end refused the confirmed deactivation', async () => {
      await loadRoom();

      await page.click('Inativar espaço');
      deactivations()[0].flush({
        deactivated: false,
        space: space({ type: 'ROOM' }),
        affectedReservations: [],
      });
      await page.settle();
      deactivations()[0].flush(apiErrorBody(422, 'O espaço já está inativo.'), {
        status: 422,
        statusText: 'Unprocessable Entity',
      });
      await page.settle();

      expect(page.element.querySelector('app-alert')?.textContent).toContain(
        'O espaço já está inativo.',
      );
    });
  });

  describe('laboratório de informática (RF026)', () => {
    it('should offer to mark a laboratory that is not a computer lab yet', async () => {
      await loadPlainLab();

      expect(page.text).toContain('ainda não está marcado como de informática');
      expect(page.button('Marcar como laboratório de informática')).toBeTruthy();
      expect(page.text).not.toContain('Softwares instalados');
    });

    it('should ask only for the active computer types', async () => {
      http.expectOne('/api/spaces/esp-1').flush(space());
      http.expectOne('/api/spaces/esp-1/computer-lab').flush(computerLab());

      const types = expectTypes();

      expect(types.request.params.get('status')).toBe('ACTIVE');
      types.flush(TYPES);
      http.expectOne('/api/spaces/esp-1/software').flush([]);
    });

    it('should ask for the type before calling the back-end', async () => {
      await loadPlainLab();

      await page.click('Marcar como laboratório de informática');

      expect(page.errors()).toEqual(['Escolha o tipo de computador.']);
    });

    it('should mark the laboratory with the chosen type and then load its software', async () => {
      await loadPlainLab();

      page.fixture.componentInstance['typeControl'].setValue('tipo-2');
      await page.click('Marcar como laboratório de informática');

      const request = http.expectOne('/api/spaces/esp-1/computer-lab');

      expect(request.request.method).toBe('PUT');
      expect(request.request.body).toEqual({ computerTypeId: 'tipo-2' });
      request.flush(computerLab({ computerTypeId: 'tipo-2', computerTypeName: 'Notebook' }));
      http.expectOne('/api/spaces/esp-1/software').flush([]);
      await page.settle();

      expect(page.text).toContain('Espaço marcado como laboratório de informática.');
      expect(page.button('Trocar tipo de computador')).toBeTruthy();
      expect(page.text).toContain('Nenhum software registrado.');
    });

    it('should change the computer type of a computer lab (RF028)', async () => {
      await loadComputerLab();

      expect(page.fixture.componentInstance['typeControl'].value).toBe('tipo-1');

      page.fixture.componentInstance['typeControl'].setValue('tipo-2');
      await page.click('Trocar tipo de computador');

      http
        .expectOne('/api/spaces/esp-1/computer-lab')
        .flush(computerLab({ computerTypeId: 'tipo-2', computerTypeName: 'Notebook' }));
      await page.settle();

      expect(page.text).toContain('Tipo de computador alterado.');
    });

    it('should show next to the field why the back-end refused the type', async () => {
      await loadPlainLab();

      page.fixture.componentInstance['typeControl'].setValue('tipo-1');
      await page.click('Marcar como laboratório de informática');
      http
        .expectOne('/api/spaces/esp-1/computer-lab')
        .flush(
          apiErrorBody(422, 'O tipo de computador está inativo.', [
            { field: 'computerTypeId', message: 'O tipo de computador está inativo.' },
          ]),
          { status: 422, statusText: 'Unprocessable Entity' },
        );
      await page.settle();

      expect(page.errors()).toEqual(['O tipo de computador está inativo.']);
    });

    it('should keep the current type as an option when it is no longer active', async () => {
      http.expectOne('/api/spaces/esp-1').flush(space());
      http
        .expectOne('/api/spaces/esp-1/computer-lab')
        .flush(computerLab({ computerTypeId: 'tipo-9', computerTypeName: 'Thin client' }));
      expectTypes().flush(TYPES);
      http.expectOne('/api/spaces/esp-1/software').flush([]);
      await page.settle();

      expect(page.fixture.componentInstance['typeOptions']().map((type) => type.name)).toEqual([
        'Thin client (inativo)',
        'Desktop',
        'Notebook',
      ]);
    });

    it('should only show the type of an inactive computer lab, without changes', async () => {
      http.expectOne('/api/spaces/esp-1').flush(space({ status: 'INACTIVE' }));
      http.expectOne('/api/spaces/esp-1/computer-lab').flush(computerLab());
      http.expectOne('/api/spaces/esp-1/software').flush([installedSoftware()]);
      await page.settle();

      expect(page.text).toContain('Desktop');
      expect(page.element.querySelector('mat-select')).toBeNull();
      expect(page.text).not.toContain('Registrar software');
      expect(page.rows()[0]).toContain('IntelliJ IDEA');
    });

    it('should show why the computer lab data could not be loaded', async () => {
      http.expectOne('/api/spaces/esp-1').flush(space());
      http
        .expectOne('/api/spaces/esp-1/computer-lab')
        .flush(apiErrorBody(500, 'Erro interno.'), { status: 500, statusText: 'Server Error' });
      expectTypes().flush(TYPES);
      await page.settle();

      expect(page.element.querySelector('app-alert')?.textContent).toContain('Erro interno.');
      expect(page.element.querySelector('mat-select')).toBeNull();
    });
  });

  describe('softwares (RF027)', () => {
    it('should list the software with type, purpose and subjects', async () => {
      await loadComputerLab();

      const row = page.rows()[0];

      expect(row).toContain('IntelliJ IDEA');
      expect(row).toContain('Proprietário');
      expect(row).toContain('Aulas de programação em Java.');
      expect(row).toContain('Arquitetura de Software, Programação Orientada a Objetos');
      expect(row).toContain('11/10/2026');
      expect(page.element.querySelector('td a')?.getAttribute('href')).toBe(
        'https://www.jetbrains.com/idea/download',
      );
    });

    it('should register a software and reload the list', async () => {
      await loadComputerLab([]);

      await page.click('Registrar software');

      expect(editorCalls).toEqual([{ labId: 'esp-1', software: undefined }]);
      http.expectOne('/api/spaces/esp-1/software').flush([installedSoftware()]);
      await page.settle();

      expect(page.text).toContain('Software registrado.');
      expect(page.rows()[0]).toContain('IntelliJ IDEA');
    });

    it('should edit a software and reload the list', async () => {
      await loadComputerLab();

      await page.click('Editar');

      expect(editorCalls).toEqual([{ labId: 'esp-1', software: installedSoftware() }]);
      http
        .expectOne('/api/spaces/esp-1/software')
        .flush([installedSoftware({ licenseType: 'FREE' })]);
      await page.settle();

      expect(page.text).toContain('Software alterado.');
      expect(page.rows()[0]).toContain('Software livre');
    });

    it('should not reload when the person gives up at the dialog', async () => {
      editorAnswer = undefined;
      await loadComputerLab();

      await page.click('Editar');

      http.expectNone('/api/spaces/esp-1/software');
    });

    it('should show why the software could not be loaded', async () => {
      http.expectOne('/api/spaces/esp-1').flush(space());
      http.expectOne('/api/spaces/esp-1/computer-lab').flush(computerLab());
      expectTypes().flush(TYPES);
      http
        .expectOne('/api/spaces/esp-1/software')
        .flush(apiErrorBody(500, 'Erro interno.'), { status: 500, statusText: 'Server Error' });
      await page.settle();

      expect(page.element.querySelector('app-alert')?.textContent).toContain('Erro interno.');
    });
  });
});
