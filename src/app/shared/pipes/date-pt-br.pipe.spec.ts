import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';

import { DatePtBrPipe } from './date-pt-br.pipe';

describe('DatePtBrPipe', () => {
  const pipe = new DatePtBrPipe();

  beforeAll(() => {
    registerLocaleData(localePt);
  });

  it('should format an ISO date using the Brazilian pattern', () => {
    expect(pipe.transform('2026-03-13')).toBe('13/03/2026');
  });

  it('should format a Date instance', () => {
    expect(pipe.transform(new Date(2026, 2, 13))).toBe('13/03/2026');
  });

  it('should return an empty string for an empty value', () => {
    expect(pipe.transform(null)).toBe('');
  });
});
