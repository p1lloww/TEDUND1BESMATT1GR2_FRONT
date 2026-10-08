import { Pipe, PipeTransform } from '@angular/core';

import { formatPhone } from '../formatting/phone';

@Pipe({ name: 'telefoneBr' })
export class TelefoneBrPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return formatPhone(value);
  }
}
