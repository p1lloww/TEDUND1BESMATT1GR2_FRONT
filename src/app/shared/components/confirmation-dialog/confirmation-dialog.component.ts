import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogTitle,
} from '@angular/material/dialog';

export type ConfirmationTone = 'primary' | 'danger';

export interface ConfirmationOptions {
  /** A pergunta, com o nome do registro: "Inativar o Laboratório de Informática 3?". */
  title: string;
  /** A consequência concreta da ação. */
  message: string;
  /** Itens que a ação afeta (as reservas de um espaço, por exemplo), listados abaixo da mensagem. */
  details?: readonly string[];
  /** Repete o verbo do título: "Inativar espaço". */
  confirmLabel: string;
  cancelLabel?: string;
  /** danger (padrão) para ações destrutivas ou de reprovação; primary para as demais. */
  tone?: ConfirmationTone;
}

/** Conteúdo do diálogo de confirmação. Abra pelo serviço Confirmation, não direto. */
@Component({
  selector: 'app-confirmation-dialog',
  imports: [MatButton, MatDialogActions, MatDialogClose, MatDialogContent, MatDialogTitle],
  templateUrl: './confirmation-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmationDialog {
  protected readonly options = inject<ConfirmationOptions>(MAT_DIALOG_DATA);
}
