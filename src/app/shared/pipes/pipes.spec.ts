import { DataBrPipe } from './data-br.pipe';
import { DataHoraBrPipe } from './data-hora-br.pipe';
import { HoraBrPipe } from './hora-br.pipe';
import { TelefoneBrPipe } from './telefone-br.pipe';

describe('pipes pt-BR', () => {
  it('formata datas como dd/mm/aaaa', () => {
    const pipe = new DataBrPipe();
    expect(pipe.transform('2026-03-13')).toBe('13/03/2026');
    expect(pipe.transform(new Date(2026, 2, 13, 7, 0))).toBe('13/03/2026');
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform('data inválida')).toBe('');
  });

  it('formata horas em 24 horas', () => {
    const pipe = new HoraBrPipe();
    expect(pipe.transform('07:00')).toBe('07:00');
    expect(pipe.transform('09:30:00')).toBe('09:30');
    expect(pipe.transform(new Date(2026, 2, 13, 18, 5))).toBe('18:05');
    expect(pipe.transform(undefined)).toBe('');
  });

  it('formata data e hora', () => {
    expect(new DataHoraBrPipe().transform(new Date(2026, 9, 5, 17, 30))).toBe('05/10/2026 17:30');
  });

  it('formata telefones', () => {
    const pipe = new TelefoneBrPipe();
    expect(pipe.transform('71999998888')).toBe('(71) 99999-8888');
    expect(pipe.transform(null)).toBe('');
  });
});
