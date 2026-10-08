import { TestBed } from '@angular/core/testing';

import { ConfirmDialogService } from './confirm-dialog.service';

describe('ConfirmDialogService', () => {
  let service: ConfirmDialogService;

  beforeEach(() => {
    service = TestBed.inject(ConfirmDialogService);
  });

  it('resolve verdadeiro quando o usuário confirma', async () => {
    const result = service.confirm({ title: 'Inativar', message: 'Deseja inativar?' });
    expect(service.request()?.title).toBe('Inativar');
    service.answer(true);
    await expect(result).resolves.toBe(true);
    expect(service.request()).toBeNull();
  });

  it('resolve falso quando o usuário cancela', async () => {
    const result = service.confirm({ title: 'Cancelar', message: 'Deseja cancelar?' });
    service.answer(false);
    await expect(result).resolves.toBe(false);
  });

  it('cancela a confirmação anterior ao abrir uma nova', async () => {
    const first = service.confirm({ title: 'A', message: 'A' });
    const second = service.confirm({ title: 'B', message: 'B' });
    await expect(first).resolves.toBe(false);
    service.answer(true);
    await expect(second).resolves.toBe(true);
  });
});
