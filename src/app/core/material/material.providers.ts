import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MAT_FORM_FIELD_DEFAULT_OPTIONS } from '@angular/material/form-field';
import { MatPaginatorIntl } from '@angular/material/paginator';

import { PtBrDateAdapter } from './pt-br-date-adapter';
import { PtBrPaginatorIntl } from './pt-br-paginator-intl';

const NUMERIC_DATE: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
};

/** Padrões do Angular Material para o SCEA: campos contornados, datas dd/mm/aaaa e textos pt-BR. */
export function provideSceaMaterial(): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
      useValue: { appearance: 'outline', floatLabel: 'always', subscriptSizing: 'dynamic' },
    },
    { provide: MAT_DATE_LOCALE, useValue: 'pt-BR' },
    { provide: DateAdapter, useClass: PtBrDateAdapter },
    {
      provide: MAT_DATE_FORMATS,
      useValue: {
        parse: { dateInput: null, timeInput: null },
        display: {
          dateInput: NUMERIC_DATE,
          timeInput: { hour: '2-digit', minute: '2-digit' },
          monthYearLabel: { month: 'short', year: 'numeric' },
          dateA11yLabel: { day: 'numeric', month: 'long', year: 'numeric' },
          monthYearA11yLabel: { month: 'long', year: 'numeric' },
          timeOptionLabel: { hour: '2-digit', minute: '2-digit' },
        },
      },
    },
    { provide: MatPaginatorIntl, useClass: PtBrPaginatorIntl },
  ]);
}
