import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

import { PageDriver } from '../../../../shared/testing/page-driver';
import { InstalledSoftware } from '../../models/space';
import { apiErrorBody, installedSoftware } from '../../testing/spaces.fixtures';
import { SoftwareDialog, SoftwareDialogData } from './software-dialog.component';

describe('SoftwareDialog', () => {
  let http: HttpTestingController;
  let page: PageDriver<SoftwareDialog>;
  let closed: (InstalledSoftware | undefined)[];

  async function setup(data: SoftwareDialogData): Promise<void> {
    closed = [];

    await TestBed.configureTestingModule({
      imports: [SoftwareDialog],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        { provide: MAT_DIALOG_DATA, useValue: data },
        {
          provide: MatDialogRef,
          useValue: { close: (saved?: InstalledSoftware) => closed.push(saved) },
        },
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    page = new PageDriver(TestBed.createComponent(SoftwareDialog));
    page.fixture.detectChanges();
    await page.settle();
  }

  afterEach(() => {
    http.verify();
  });

  async function addSubject(name: string): Promise<void> {
    page.fixture.componentInstance['addSubject']({
      value: name,
      chipInput: { clear: () => undefined },
    } as never);
    await page.settle();
  }

  function chips(): string[] {
    return Array.from(page.element.querySelectorAll('mat-chip-row')).map((chip) =>
      (chip.textContent ?? '').replace('×', '').trim(),
    );
  }

  async function fill(): Promise<void> {
    await page.type('input[formControlName="name"]', ' IntelliJ IDEA ');
    await page.type(
      'input[formControlName="downloadUrl"]',
      'https://www.jetbrains.com/idea/download',
    );
    page.fixture.componentInstance['form'].controls.licenseType.setValue('PROPRIETARY');
    await page.type('textarea[formControlName="purpose"]', 'Aulas de programação em Java.');
  }

  describe('registro', () => {
    beforeEach(async () => {
      await setup({ labId: 'esp-1' });
    });

    it('should register the software with its subjects and close with it (RF027)', async () => {
      await fill();
      await addSubject('Arquitetura de Software');
      await addSubject(' Arquitetura de Software ');
      await addSubject('Programação Orientada a Objetos');
      await page.click('Registrar software');

      const request = http.expectOne('/api/spaces/esp-1/software');

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({
        name: 'IntelliJ IDEA',
        downloadUrl: 'https://www.jetbrains.com/idea/download',
        licenseType: 'PROPRIETARY',
        purpose: 'Aulas de programação em Java.',
        subjects: ['Arquitetura de Software', 'Programação Orientada a Objetos'],
      });

      request.flush(installedSoftware());
      await page.settle();

      expect(closed).toEqual([installedSoftware()]);
    });

    it('should include the subject that was typed but not confirmed with Enter', async () => {
      await fill();
      page.input('input[placeholder="Nova disciplina"]').value = 'Banco de Dados';
      await page.click('Registrar software');

      const request = http.expectOne('/api/spaces/esp-1/software');

      expect(request.request.body.subjects).toEqual(['Banco de Dados']);
      request.flush(installedSoftware());
    });

    it('should ask for the required fields before calling the back-end', async () => {
      await page.click('Registrar software');

      http.expectNone('/api/spaces/esp-1/software');
      expect(page.errors()).toEqual([
        'Informe o nome do software.',
        'Informe a URL de download.',
        'Escolha o tipo do software.',
        'Informe o objetivo do uso.',
      ]);
    });

    it('should stay open with the back-end validation next to the field (RNF022)', async () => {
      await fill();
      await page.click('Registrar software');

      http.expectOne('/api/spaces/esp-1/software').flush(
        apiErrorBody(422, 'Informe uma URL de download válida (http ou https).', [
          {
            field: 'downloadUrl',
            message: 'Informe uma URL de download válida (http ou https).',
          },
        ]),
        { status: 422, statusText: 'Unprocessable Entity' },
      );
      await page.settle();

      expect(page.errors()).toEqual(['Informe uma URL de download válida (http ou https).']);
      expect(closed).toEqual([]);
    });

    it('should show the refusal of the subjects and the one of the lab', async () => {
      await fill();
      await page.click('Registrar software');
      http
        .expectOne('/api/spaces/esp-1/software')
        .flush(
          apiErrorBody(422, 'Cada disciplina deve ter no máximo 150 caracteres.', [
            { field: 'subjects', message: 'Cada disciplina deve ter no máximo 150 caracteres.' },
          ]),
          { status: 422, statusText: 'Unprocessable Entity' },
        );
      await page.settle();

      expect(page.element.querySelector('app-alert')?.textContent).toContain(
        'Cada disciplina deve ter no máximo 150 caracteres.',
      );

      await page.click('Registrar software');
      http
        .expectOne('/api/spaces/esp-1/software')
        .flush(
          apiErrorBody(422, 'O laboratório está inativo e não recebe novos vínculos.', [
            { field: 'status', message: 'O laboratório está inativo e não recebe novos vínculos.' },
          ]),
          { status: 422, statusText: 'Unprocessable Entity' },
        );
      await page.settle();

      expect(page.element.querySelector('app-alert')?.textContent).toContain(
        'O laboratório está inativo e não recebe novos vínculos.',
      );
    });
  });

  describe('edição', () => {
    beforeEach(async () => {
      await setup({ labId: 'esp-1', software: installedSoftware() });
    });

    it('should start with the data of the software', () => {
      expect(page.element.querySelector('h2')?.textContent).toContain('Editar software');
      expect(page.input('input[formControlName="name"]').value).toBe('IntelliJ IDEA');
      expect(chips()).toEqual(['Arquitetura de Software', 'Programação Orientada a Objetos']);
    });

    it('should update the software without a removed subject (RF028)', async () => {
      page.fixture.componentInstance['removeSubject']('Arquitetura de Software');
      page.fixture.componentInstance['form'].controls.licenseType.setValue('FREE');
      await page.click('Salvar software');

      const request = http.expectOne('/api/spaces/esp-1/software/sw-1');

      expect(request.request.method).toBe('PUT');
      expect(request.request.body).toEqual({
        name: 'IntelliJ IDEA',
        downloadUrl: 'https://www.jetbrains.com/idea/download',
        licenseType: 'FREE',
        purpose: 'Aulas de programação em Java.',
        subjects: ['Programação Orientada a Objetos'],
      });

      request.flush(installedSoftware({ licenseType: 'FREE' }));
      await page.settle();

      expect(closed).toHaveLength(1);
    });
  });
});
