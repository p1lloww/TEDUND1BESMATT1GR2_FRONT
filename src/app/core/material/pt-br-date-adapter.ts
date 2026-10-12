import { Injectable } from '@angular/core';
import { NativeDateAdapter } from '@angular/material/core';

const DATE_PATTERN = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;

/** Lê a data digitada como dd/mm/aaaa; o adaptador nativo leria 13/10/2026 como data inválida. */
@Injectable()
export class PtBrDateAdapter extends NativeDateAdapter {
  override parse(value: unknown, parseFormat?: unknown): Date | null {
    if (typeof value !== 'string') {
      return super.parse(value, parseFormat);
    }

    const text = value.trim();

    if (!text) {
      return null;
    }

    const match = DATE_PATTERN.exec(text);

    if (!match) {
      return this.invalid();
    }

    const day = Number(match[1]);
    const month = Number(match[2]) - 1;
    const year = Number(match[3]);
    const date = new Date(year, month, day);

    // new Date(2026, 1, 30) vira 2 de março: dia e mês precisam continuar os digitados.
    return date.getMonth() === month && date.getDate() === day ? date : this.invalid();
  }
}
