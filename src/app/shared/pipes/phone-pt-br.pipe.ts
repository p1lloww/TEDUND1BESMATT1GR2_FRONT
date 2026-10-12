import { Pipe, PipeTransform } from '@angular/core';

import { formatPhonePtBr } from '../directives/phone-mask.directive';

/** Mostra o telefone que o back-end guarda só com dígitos: 71988887777 vira (71) 98888-7777. */
@Pipe({
  name: 'phonePtBr',
})
export class PhonePtBrPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return formatPhonePtBr(value);
  }
}
