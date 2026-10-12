import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { map, Observable } from 'rxjs';

import { ConfirmationDialog, ConfirmationOptions } from './confirmation-dialog.component';

/**
 * Pede confirmação antes de uma ação de impacto (inativar, reprovar, cancelar, revogar perfil).
 *
 * this.confirmation.confirm({ title, message, confirmLabel }).subscribe((confirmed) => { ... });
 */
@Injectable({ providedIn: 'root' })
export class Confirmation {
  private readonly dialog = inject(MatDialog);

  /** Emite true se a pessoa confirmou; false se desistiu, apertou Esc ou clicou fora. */
  confirm(options: ConfirmationOptions): Observable<boolean> {
    return this.dialog
      .open<ConfirmationDialog, ConfirmationOptions, boolean>(ConfirmationDialog, {
        data: options,
        role: 'alertdialog',
        width: '28rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(map((confirmed) => confirmed === true));
  }
}
