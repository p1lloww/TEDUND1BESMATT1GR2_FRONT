/**
 * Datas entre a tela e a API. A tela trabalha com `Date` (o `mat-datepicker`, que mostra
 * dd/mm/aaaa em qualquer navegador); a API recebe e devolve `aaaa-mm-dd`. As duas conversões
 * usam o fuso local, para a data não mudar de dia ao passar por UTC.
 */
export function toIsoDate(date: Date | null): string {
  if (!date) {
    return '';
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

/** `aaaa-mm-dd` para `Date` à meia-noite local; texto vazio ou fora do formato vira `null`. */
export function fromIsoDate(text: string | null | undefined): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text ?? '');

  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
}

/** Hora do `mat-timepicker` para a API: `HH:mm`, 24 horas. Sem hora, texto vazio. */
export function toIsoTime(time: Date | null): string {
  if (!time) {
    return '';
  }

  return `${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}`;
}

/** `HH:mm` da API ou da URL para `Date` (o dia não importa); fora do formato vira `null`. */
export function fromIsoTime(text: string | null | undefined): Date | null {
  const match = /^(\d{2}):(\d{2})$/.exec(text ?? '');

  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) {
    return null;
  }

  const time = new Date();
  time.setHours(Number(match[1]), Number(match[2]), 0, 0);

  return time;
}
