import { TimePtBrPipe } from './time-pt-br.pipe';

describe('TimePtBrPipe', () => {
  const pipe = new TimePtBrPipe();

  it('should preserve a 24-hour time', () => {
    expect(pipe.transform('07:05')).toBe('07:05');
  });

  it('should remove seconds from a time', () => {
    expect(pipe.transform('19:30:45')).toBe('19:30');
  });

  it('should reject an invalid time', () => {
    expect(pipe.transform('25:70')).toBe('');
  });

  it('should return an empty string for an empty value', () => {
    expect(pipe.transform(null)).toBe('');
  });
});
