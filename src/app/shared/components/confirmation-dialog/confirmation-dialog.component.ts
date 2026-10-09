import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';

export type ConfirmationDialogTone = 'primary' | 'danger';

@Component({
  selector: 'app-confirmation-dialog',
  templateUrl: './confirmation-dialog.component.html',
  styleUrl: './confirmation-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmationDialog {
  readonly title = input('Confirmar ação');
  readonly message = input.required<string>();
  readonly confirmLabel = input('Confirmar');
  readonly cancelLabel = input('Cancelar');
  readonly tone = input<ConfirmationDialogTone>('danger');

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  private readonly dialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open(): void {
    const dialog = this.dialog().nativeElement;

    if (!dialog.open) {
      dialog.showModal();
    }
  }

  close(): void {
    const dialog = this.dialog().nativeElement;

    if (dialog.open) {
      dialog.close();
    }
  }

  confirm(): void {
    this.confirmed.emit();
    this.close();
  }

  cancel(event?: Event): void {
    event?.preventDefault();
    this.cancelled.emit();
    this.close();
  }
}