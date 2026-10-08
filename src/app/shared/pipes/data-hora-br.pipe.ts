import { Pipe, PipeTransform } from '@angular/core';

import { formatDateSafe } from '../formatting/format-date';

@Pipe({ name: 'dataHoraBr' })
export class DataHoraBrPipe implements PipeTransform {
  transform(value: string | number | Date | null | undefined): string {
    return formatDateSafe(value, 'dd/MM/yyyy HH:mm');
  }
}
