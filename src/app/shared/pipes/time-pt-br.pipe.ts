import { formatDate } from '@angular/common';
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'timePtBr',
})
export class TimePtBrPipe implements PipeTransform {
  transform(
    value: Date | string | number | null | undefined,
  ): string {
    if (value === null || value === undefined || value === '') {
      return '';
    }

    if (typeof value === 'string') {
      const timeOnly = /^(\d{2}):(\d{2})(?::\d{2})?$/.exec(value);

      if (timeOnly) {
        const hours = Number(timeOnly[1]);
        const minutes = Number(timeOnly[2]);

        if (hours <= 23 && minutes <= 59) {
          return `${timeOnly[1]}:${timeOnly[2]}`;
        }

        return '';
      }
    }

    try {
      return formatDate(value, 'HH:mm', 'pt-BR');
    } catch {
      return '';
    }
  }
}