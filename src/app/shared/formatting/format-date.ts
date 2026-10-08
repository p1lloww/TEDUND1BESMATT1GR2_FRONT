import { formatDate } from '@angular/common';

import { APP_LOCALE } from './locale';

export function formatDateSafe(
  value: string | number | Date | null | undefined,
  pattern: string,
): string {
  if (value === null || value === undefined || value === '') {
    return '';
  }
  try {
    return formatDate(value, pattern, APP_LOCALE);
  } catch {
    return '';
  }
}
