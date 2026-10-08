import { Pipe, PipeTransform } from '@angular/core';

import { formatDateSafe } from '../formatting/format-date';

const TIME_ONLY = /^(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/;

@Pipe({ name: 'horaBr' })
export class HoraBrPipe implements PipeTransform {
  transform(value: string | number | Date | null | undefined): string {
    if (typeof value === 'string') {
      const match = TIME_ONLY.exec(value);
      if (match) {
        return `${match[1]}:${match[2]}`;
      }
    }
    return formatDateSafe(value, 'HH:mm');
  }
}
