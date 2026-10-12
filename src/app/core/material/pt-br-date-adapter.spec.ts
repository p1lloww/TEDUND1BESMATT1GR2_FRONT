import { TestBed } from '@angular/core/testing';
import { MAT_DATE_LOCALE } from '@angular/material/core';

import { PtBrDateAdapter } from './pt-br-date-adapter';

describe('PtBrDateAdapter', () => {
  let adapter: PtBrDateAdapter;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PtBrDateAdapter, { provide: MAT_DATE_LOCALE, useValue: 'pt-BR' }],
    });

    adapter = TestBed.inject(PtBrDateAdapter);
  });

  it('should read a date typed as dd/mm/aaaa', () => {
    const date = adapter.parse('13/10/2026');

    expect(date?.getFullYear()).toBe(2026);
    expect(date?.getMonth()).toBe(9);
    expect(date?.getDate()).toBe(13);
  });

  it('should accept day and month without the leading zero', () => {
    const date = adapter.parse('3/4/2026');

    expect(date?.getMonth()).toBe(3);
    expect(date?.getDate()).toBe(3);
  });

  it('should treat an empty field as no date', () => {
    expect(adapter.parse('  ')).toBeNull();
  });

  it('should reject a day that does not exist in the month', () => {
    const date = adapter.parse('30/02/2026');

    expect(date).not.toBeNull();
    expect(adapter.isValid(date as Date)).toBe(false);
  });

  it('should reject text that is not a date', () => {
    const date = adapter.parse('amanhã');

    expect(adapter.isValid(date as Date)).toBe(false);
  });
});
