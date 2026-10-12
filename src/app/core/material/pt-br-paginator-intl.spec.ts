import { PtBrPaginatorIntl } from './pt-br-paginator-intl';

describe('PtBrPaginatorIntl', () => {
  const intl = new PtBrPaginatorIntl();

  it('should describe the range of the current page', () => {
    expect(intl.getRangeLabel(0, 10, 37)).toBe('1 a 10 de 37');
    expect(intl.getRangeLabel(3, 10, 37)).toBe('31 a 37 de 37');
  });

  it('should describe an empty list', () => {
    expect(intl.getRangeLabel(0, 10, 0)).toBe('0 de 0');
  });
});
