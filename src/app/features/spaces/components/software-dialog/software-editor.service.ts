import { inject, Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable } from 'rxjs';

import { InstalledSoftware } from '../../models/space';
import { SoftwareDialog, SoftwareDialogData } from './software-dialog.component';

/**
 * Abre o diálogo de software de um laboratório de informática.
 *
 * this.softwareEditor.open(labId, software).subscribe((saved) => { if (saved) { ... } });
 */
@Injectable({ providedIn: 'root' })
export class SoftwareEditor {
  private readonly dialog = inject(MatDialog);

  /** Emite o software gravado; undefined se a pessoa desistiu. Sem `software`, é um registro novo. */
  open(labId: string, software?: InstalledSoftware): Observable<InstalledSoftware | undefined> {
    return this.dialog
      .open<SoftwareDialog, SoftwareDialogData, InstalledSoftware>(SoftwareDialog, {
        data: { labId, software },
        width: '36rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed();
  }
}
