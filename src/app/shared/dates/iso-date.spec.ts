import { fromIsoDate, toIsoDate } from './iso-date';

describe('iso-date', () => {
  it('should write the local date, without going through UTC', () => {
    expect(toIsoDate(new Date(2026, 9, 14, 23, 30))).toBe('2026-10-14');
    expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('should write nothing for an empty date', () => {
    expect(toIsoDate(null)).toBe('');
  });

  it('should read the date of the API at local midnight', () => {
    expect(fromIsoDate('2026-10-14')).toEqual(new Date(2026, 9, 14));
  });

  it('should read empty or malformed text as no date', () => {
    expect(fromIsoDate('')).toBeNull();
    expect(fromIsoDate(null)).toBeNull();
    expect(fromIsoDate('14/10/2026')).toBeNull();
  });
});
