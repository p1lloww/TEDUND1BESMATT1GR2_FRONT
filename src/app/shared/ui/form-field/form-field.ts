import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  afterRenderEffect,
  computed,
  inject,
  input,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl } from '@angular/forms';
import { startWith, switchMap } from 'rxjs';

@Component({
  selector: 'app-form-field',
  templateUrl: './form-field.html',
  styleUrl: './form-field.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class FormField {
  readonly label = input.required<string>();
  readonly control = input.required<AbstractControl>();
  readonly inputId = input.required<string>();
  readonly required = input(false);
  readonly hint = input<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly changes = toSignal(
    toObservable(this.control).pipe(switchMap((control) => control.events.pipe(startWith(null)))),
    { initialValue: null },
  );

  protected readonly message = computed(() => {
    this.changes();
    const control = this.control();
    const errors = control.errors;
    if (!errors) {
      return null;
    }
    const server = errors['server'];
    if (typeof server === 'string' && server.length > 0) {
      return server;
    }
    if (errors['required'] && control.touched) {
      return 'Campo obrigatório.';
    }
    return null;
  });

  constructor() {
    afterRenderEffect(() => {
      const message = this.message();
      const id = this.inputId();
      const hasHint = !!this.hint();
      const field = this.host.nativeElement.querySelector<HTMLElement>('input, select, textarea');
      if (!field) {
        return;
      }
      if (this.required()) {
        field.setAttribute('aria-required', 'true');
      }
      if (message) {
        field.setAttribute('aria-invalid', 'true');
        field.setAttribute('aria-describedby', `${id}-error`);
        return;
      }
      field.removeAttribute('aria-invalid');
      if (hasHint) {
        field.setAttribute('aria-describedby', `${id}-hint`);
      } else {
        field.removeAttribute('aria-describedby');
      }
    });
  }
}
