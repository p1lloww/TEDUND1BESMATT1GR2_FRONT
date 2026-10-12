import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable, of, Subject, throwError } from 'rxjs';

import { Prompt } from './prompt.service';

describe('Prompt', () => {
  let prompt: Prompt;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } }],
    });

    prompt = TestBed.inject(Prompt);
  });

  afterEach(() => {
    TestBed.inject(MatDialog).closeAll();
  });

  function dialog(): HTMLElement | null {
    return document.querySelector('mat-dialog-container');
  }

  function input(): HTMLInputElement {
    return dialog()?.querySelector('input, textarea') as HTMLInputElement;
  }

  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
  }

  async function type(value: string): Promise<void> {
    input().value = value;
    input().dispatchEvent(new Event('input'));
    await settle();
  }

  async function confirm(): Promise<void> {
    (dialog()?.querySelector('button[type="submit"]') as HTMLButtonElement).click();
    await settle();
  }

  async function open(submit: (value: string) => Observable<string>, initialValue = '') {
    const results: (string | undefined)[] = [];

    prompt
      .ask({
        title: 'Registrar reitor',
        label: 'Nome do reitor',
        field: 'name',
        initialValue,
        confirmLabel: 'Registrar reitor',
        requiredMessage: 'Informe o nome do reitor.',
        maxLength: 150,
        submit,
      })
      .subscribe((result) => results.push(result));

    await settle();

    return results;
  }

  it('should save the trimmed value and emit what the call returned', async () => {
    const sent: string[] = [];
    const results = await open((value) => {
      sent.push(value);
      return of('salvo');
    });

    await type('  Maria Souza  ');
    await confirm();

    expect(sent).toEqual(['Maria Souza']);
    expect(results).toEqual(['salvo']);
    expect(dialog()).toBeNull();
  });

  it('should not call the back-end with an empty value', async () => {
    let calls = 0;
    const results = await open(() => {
      calls++;
      return of('salvo');
    });

    await confirm();

    expect(calls).toBe(0);
    expect(results).toEqual([]);
    expect(dialog()?.textContent).toContain('Informe o nome do reitor.');
  });

  it('should stay open and show the back-end error next to the field', async () => {
    const results = await open(() =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: {
              status: 400,
              error: 'Requisição inválida',
              message: 'Requisição inválida.',
              path: '/institutions/1/rector',
              timestamp: '2026-10-12T12:00:00Z',
              fields: [{ field: 'name', message: 'Tamanho máximo de 150 caracteres.' }],
            },
          }),
      ),
    );

    await type('Maria Souza');
    await confirm();

    expect(results).toEqual([]);
    expect(dialog()?.querySelector('mat-error')?.textContent).toContain(
      'Tamanho máximo de 150 caracteres.',
    );
    expect(dialog()?.querySelector('app-alert')).toBeNull();
  });

  it('should show a business rule refusal as a general message', async () => {
    await open(() =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 422,
            error: {
              status: 422,
              error: 'Regra de negócio',
              message: 'A IES está inativa.',
              path: '/institutions/1/rector',
              timestamp: '2026-10-12T12:00:00Z',
            },
          }),
      ),
    );

    await type('Maria Souza');
    await confirm();

    expect(dialog()?.querySelector('app-alert')?.textContent).toContain('A IES está inativa.');
  });

  it('should emit undefined when the person gives up', async () => {
    const results = await open(() => of('salvo'), 'Maria Souza');

    (dialog()?.querySelector('button[type="button"]') as HTMLButtonElement).click();
    await settle();

    expect(results).toEqual([undefined]);
  });

  it('should block a second click while the first save is running', async () => {
    const pending = new Subject<string>();
    let calls = 0;
    await open(() => {
      calls++;
      return pending;
    }, 'Maria Souza');

    await confirm();

    const button = dialog()?.querySelector('button[type="submit"]') as HTMLButtonElement;

    expect(button.disabled).toBe(true);
    expect(button.textContent).toContain('Salvando...');
    expect(calls).toBe(1);

    pending.next('salvo');
    pending.complete();
    await settle();
  });
});
