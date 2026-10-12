import { PhonePtBrPipe } from './phone-pt-br.pipe';

describe('PhonePtBrPipe', () => {
  const pipe = new PhonePtBrPipe();

  it('should format a mobile number', () => {
    expect(pipe.transform('71988887777')).toBe('(71) 98888-7777');
  });

  it('should format a landline number', () => {
    expect(pipe.transform('7132038800')).toBe('(71) 3203-8800');
  });

  it('should be empty without a number', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform('')).toBe('');
  });
});
