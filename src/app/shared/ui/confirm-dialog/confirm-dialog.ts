import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  inject,
  viewChild,
} from '@angular/core';

import { ConfirmDialogService } from './confirm-dialog.service';

@Component({
  selector: 'app-confirm-dialog',
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialog {
  protected readonly service = inject(ConfirmDialogService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterRenderEffect(() => {
      const element = this.dialog().nativeElement;
      const shouldBeOpen = this.service.request() !== null;
      if (shouldBeOpen && !element.open && typeof element.showModal === 'function') {
        element.showModal();
      } else if (!shouldBeOpen && element.open) {
        element.close();
      }
    });
  }

  protected cancel(event: Event): void {
    event.preventDefault();
    this.service.answer(false);
  }

  protected backdropClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.service.answer(false);
    }
  }
}
