import { Directive, ElementRef, forwardRef, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { formatPhone, limitPhoneDigits } from '../formatting/phone';

@Directive({
  selector: 'input[appPhoneMask]',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => PhoneMaskDirective),
      multi: true,
    },
  ],
  host: {
    type: 'tel',
    inputmode: 'tel',
    autocomplete: 'tel-national',
    maxlength: '15',
    '(input)': 'handleInput()',
    '(blur)': 'handleBlur()',
  },
})
export class PhoneMaskDirective implements ControlValueAccessor {
  private readonly input = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: string | null): void {
    this.input.value = formatPhone(value);
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.input.disabled = isDisabled;
  }

  protected handleInput(): void {
    const digits = limitPhoneDigits(this.input.value);
    this.input.value = formatPhone(digits);
    this.onChange(digits);
  }

  protected handleBlur(): void {
    this.onTouched();
  }
}
