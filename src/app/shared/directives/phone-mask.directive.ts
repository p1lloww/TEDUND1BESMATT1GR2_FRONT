import { Directive, ElementRef, forwardRef, inject, Renderer2 } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export function phoneDigits(value: string | null | undefined): string {
  return (value ?? '').replace(/\D/g, '').slice(0, 11);
}

export function formatPhonePtBr(value: string | null | undefined): string {
  const digits = phoneDigits(value);

  if (!digits) {
    return '';
  }

  if (digits.length <= 2) {
    return `(${digits}`;
  }

  const areaCode = digits.slice(0, 2);
  const number = digits.slice(2);
  const prefixLength = digits.length === 11 ? 5 : 4;
  const prefix = number.slice(0, prefixLength);
  const suffix = number.slice(prefixLength);

  return `(${areaCode}) ${prefix}${suffix ? `-${suffix}` : ''}`;
}

@Directive({
  selector: 'input[appPhoneMask]',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => PhoneMask),
      multi: true,
    },
  ],
  host: {
    '(input)': 'handleInput($event)',
    '(blur)': 'handleBlur()',
    inputmode: 'numeric',
    autocomplete: 'tel',
    maxlength: '15',
  },
})
export class PhoneMask implements ControlValueAccessor {
  private readonly element = inject(ElementRef<HTMLInputElement>);
  private readonly renderer = inject(Renderer2);

  private onChange: (value: string) => void = () => {
    // replaced by registerOnChange
  };
  private onTouched: () => void = () => {
    // replaced by registerOnTouched
  };

  writeValue(value: string | null): void {
    this.renderer.setProperty(this.element.nativeElement, 'value', formatPhonePtBr(value));
  }

  registerOnChange(callback: (value: string) => void): void {
    this.onChange = callback;
  }

  registerOnTouched(callback: () => void): void {
    this.onTouched = callback;
  }

  setDisabledState(disabled: boolean): void {
    this.renderer.setProperty(this.element.nativeElement, 'disabled', disabled);
  }

  protected handleInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = phoneDigits(input.value);

    this.renderer.setProperty(input, 'value', formatPhonePtBr(digits));
    this.onChange(digits);
  }

  protected handleBlur(): void {
    this.onTouched();
  }
}
