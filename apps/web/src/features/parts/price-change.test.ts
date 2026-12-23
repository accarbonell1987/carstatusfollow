import { describe, expect, it } from 'vitest';

import { describePriceChange, readPriceChange } from './price-change';

const preview = { total: 10, changed: 7, unpriced: 2, examples: [], previewToken: 'token' };

describe('readPriceChange', () => {
  it('reads the percentage as it is typed and gives it a sign', () => {
    expect(readPriceChange({ direction: 'raise', percent: '7,5', brand: null })).toEqual({
      request: { percent: 7.5, brand: null },
    });
    expect(readPriceChange({ direction: 'lower', percent: '10', brand: 'NGK' })).toEqual({
      request: { percent: -10, brand: 'NGK' },
    });
    expect(readPriceChange({ direction: 'raise', percent: '1.000', brand: null })).toEqual({
      request: { percent: 1000, brand: null },
    });
  });

  it.each([
    ['raise', ''],
    ['raise', '0'],
    ['raise', '1.001'],
    ['lower', '100'],
  ] as const)('refuses to %s by "%s"', (direction, percent) => {
    expect(readPriceChange({ direction, percent, brand: null })).toHaveProperty('error');
  });
});

describe('describePriceChange', () => {
  it('accounts for every part in the scope', () => {
    expect(describePriceChange(preview)).toBe(
      'Cambian 7 repuestos de 10. 2 repuestos sin precio siguen en 0. 1 repuesto queda igual por el redondeo.'
    );
  });

  it('says so when nothing changes', () => {
    expect(describePriceChange({ ...preview, total: 1, changed: 0, unpriced: 1 })).toBe(
      'Ningún precio cambia. 1 repuesto sin precio sigue en 0.'
    );
  });
});
