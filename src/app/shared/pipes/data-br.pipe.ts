import { Pipe, PipeTransform } from '@angular/core';

import { formatDateSafe } from '../formatting/format-date';

@Pipe({ name: 'dataBr' })
export class DataBrPipe implements PipeTransform {
  transform(value: string | number | Date | null | undefined): string {
    return formatDateSafe(value, 'dd/MM/yyyy');
  }
}
