import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';

import { Confirmation } from './confirmation.service';

describe('Confirmation', () => {
  let confirmation: Confirmation;

  beforeEach(() => {
    // Sem animação o diálogo fecha na hora; o jsdom não dispara o fim da animação de saída.
    TestBed.configureTestingModule({
      providers: [{ provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } }],
    });

    confirmation = TestBed.inject(Confirmation);
  });

  afterEach(() => {
    TestBed.inject(MatDialog).closeAll();
  });

  function dialog(): HTMLElement {
    return document.querySelector('mat-dialog-container') as HTMLElement;
  }

  function buttons(): HTMLButtonElement[] {
    return Array.from(dialog().querySelectorAll('button'));
  }

  async function open(options = {}): Promise<boolean[]> {
    const results: boolean[] = [];

    confirmation
      .confirm({
        title: 'Inativar o Laboratório de Informática 3?',
        message: 'O espaço deixa de receber novas solicitações.',
        confirmLabel: 'Inativar espaço',
        ...options,
      })
      .subscribe((confirmed) => results.push(confirmed));

    await TestBed.inject(MatDialog).openDialogs[0].afterOpened().toPromise();
    TestBed.tick();

    return results;
  }

  async function closed(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
  }

  it('should ask the question with the consequence and the two actions', async () => {
    await open();

    expect(dialog().getAttribute('role')).toBe('alertdialog');
    expect(dialog().textContent).toContain('Inativar o Laboratório de Informática 3?');
    expect(dialog().textContent).toContain('O espaço deixa de receber novas solicitações.');
    expect(buttons().map((button) => button.textContent?.trim())).toEqual([
      'Voltar',
      'Inativar espaço',
    ]);
  });

  it('should list what the action affects below the consequence', async () => {
    await open({ details: ['20/10/2026, 19:00 às 21:00, Maria Souza'] });

    const items = Array.from(dialog().querySelectorAll('li')).map((item) => item.textContent);

    expect(items).toEqual(['20/10/2026, 19:00 às 21:00, Maria Souza']);
  });

  it('should not render the list without details', async () => {
    await open();

    expect(dialog().querySelector('ul')).toBeNull();
  });

  it('should emit true when the person confirms', async () => {
    const results = await open();

    buttons()[1].click();
    await closed();

    expect(results).toEqual([true]);
  });

  it('should emit false when the person gives up', async () => {
    const results = await open();

    buttons()[0].click();
    await closed();

    expect(results).toEqual([false]);
  });

  it('should emit false when the dialog is dismissed without an answer', async () => {
    const results = await open();

    TestBed.inject(MatDialog).closeAll();
    await closed();

    expect(results).toEqual([false]);
  });

  it('should mark a destructive confirmation as danger by default', async () => {
    await open();

    expect(buttons()[1].classList.contains('button-danger')).toBe(true);
  });

  it('should use the primary tone when the action is not destructive', async () => {
    await open({ tone: 'primary', confirmLabel: 'Aprovar reserva', cancelLabel: 'Cancelar' });

    expect(buttons()[1].classList.contains('button-danger')).toBe(false);
    expect(buttons()[0].textContent?.trim()).toBe('Cancelar');
  });
});
