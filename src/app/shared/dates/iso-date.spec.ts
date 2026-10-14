import { fromIsoDate, fromIsoTime, toIsoDate, toIsoTime } from './iso-date';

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

describe('iso-time', () => {
  it('should write the time in 24 hours', () => {
    expect(toIsoTime(new Date(2026, 9, 14, 8, 5))).toBe('08:05');
    expect(toIsoTime(new Date(2026, 9, 14, 22, 30))).toBe('22:30');
    expect(toIsoTime(null)).toBe('');
  });

  it('should read the time of the API and of the URL', () => {
    const time = fromIsoTime('14:30');
    expect(time?.getHours()).toBe(14);
    expect(time?.getMinutes()).toBe(30);
  });

  it('should read empty or malformed text as no time', () => {
    expect(fromIsoTime('')).toBeNull();
    expect(fromIsoTime(null)).toBeNull();
    expect(fromIsoTime('8:00')).toBeNull();
    expect(fromIsoTime('24:00')).toBeNull();
  });
});
