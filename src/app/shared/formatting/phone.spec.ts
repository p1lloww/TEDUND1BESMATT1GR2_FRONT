import { formatPhone, limitPhoneDigits, onlyDigits } from './phone';

describe('phone', () => {
  it('extrai apenas dígitos', () => {
    expect(onlyDigits('(71) 99999-8888')).toBe('71999998888');
    expect(onlyDigits(null)).toBe('');
  });

  it('limita a 11 dígitos', () => {
    expect(limitPhoneDigits('719999988889999')).toBe('71999998888');
  });

  it('formata celular com 11 dígitos', () => {
    expect(formatPhone('71999998888')).toBe('(71) 99999-8888');
  });

  it('formata fixo com 10 dígitos', () => {
    expect(formatPhone('7133334444')).toBe('(71) 3333-4444');
  });

  it('formata parcialmente durante a digitação', () => {
    expect(formatPhone('')).toBe('');
    expect(formatPhone('7')).toBe('(7');
    expect(formatPhone('71')).toBe('(71');
    expect(formatPhone('719')).toBe('(71) 9');
    expect(formatPhone('71999')).toBe('(71) 999');
    expect(formatPhone('719999')).toBe('(71) 9999');
    expect(formatPhone('7199999')).toBe('(71) 9999-9');
  });

  it('remove o código do país 55', () => {
    expect(formatPhone('+55 71 99999-8888')).toBe('(71) 99999-8888');
  });
});
