import { formatDate } from '@angular/common';
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'datePtBr',
})
export class DatePtBrPipe implements PipeTransform {
  transform(
    value: Date | string | number | null | undefined,
  ): string {
    if (value === null || value === undefined || value === '') {
      return '';
    }

    if (typeof value === 'string') {
      const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

      if (dateOnly) {
        const [, year, month, day] = dateOnly;
        return `${day}/${month}/${year}`;
      }
    }

    try {
      return formatDate(value, 'dd/MM/yyyy', 'pt-BR');
    } catch {
      return '';
    }
  }
}