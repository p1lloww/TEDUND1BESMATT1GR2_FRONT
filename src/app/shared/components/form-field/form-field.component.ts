import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  Renderer2,
} from '@angular/core';

@Component({
  selector: 'app-form-field',
  templateUrl: './form-field.component.html',
  styleUrl: './form-field.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormField {
  readonly label = input.required<string>();
  readonly inputId = input.required<string>();
  readonly required = input(false);
  readonly hint = input('');
  readonly errors = input<readonly string[]>([]);

  protected readonly errorsId = computed(() => `${this.inputId()}-errors`);
  protected readonly hintId = computed(() => `${this.inputId()}-hint`);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);

  constructor() {
    // Liga o campo projetado (<input id="...">) às mensagens, para o leitor de tela lê-las.
    afterRenderEffect(() => {
      const control = this.findControl();

      if (!control) {
        return;
      }

      const hasErrors = this.errors().length > 0;
      const describedBy = hasErrors ? this.errorsId() : this.hint() ? this.hintId() : null;

      this.setAttribute(control, 'aria-describedby', describedBy);
      this.setAttribute(control, 'aria-invalid', hasErrors ? 'true' : null);
    });
  }

  private findControl(): HTMLElement | undefined {
    const id = this.inputId();

    return Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[id]')).find(
      (element) => element.id === id,
    );
  }

  private setAttribute(element: HTMLElement, name: string, value: string | null): void {
    if (value === null) {
      this.renderer.removeAttribute(element, name);
    } else {
      this.renderer.setAttribute(element, name, value);
    }
  }
}
