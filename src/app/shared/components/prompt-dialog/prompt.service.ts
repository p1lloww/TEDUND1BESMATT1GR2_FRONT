import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable } from 'rxjs';

import { PromptDialog, PromptOptions } from './prompt-dialog.component';

/**
 * Diálogo que pede um valor só (um nome, um motivo) e grava. Ele fica aberto enquanto a gravação
 * falhar, com o erro do back-end junto ao campo.
 *
 * this.prompt.ask({ title, label, field: 'name', confirmLabel, requiredMessage, submit })
 *   .subscribe((saved) => { if (saved) { ... } });
 */
@Injectable({ providedIn: 'root' })
export class Prompt {
  private readonly dialog = inject(MatDialog);

  /** Emite o resultado de `submit` quando gravou; undefined se a pessoa desistiu. */
  ask<T>(options: PromptOptions<T>): Observable<T | undefined> {
    return this.dialog
      .open<PromptDialog<T>, PromptOptions<T>, T>(PromptDialog, {
        data: options,
        width: '28rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed();
  }
}
