import { describe, expect, it } from 'vitest';

import { describePriceChange, describePriceChangeRequest, readPriceChange } from './price-change';

const preview = { total: 10, changed: 7, unpriced: 2, examples: [], previewToken: 'token' };

describe('readPriceChange', () => {
  it('reads the percentage as it is typed and gives it a sign', () => {
    expect(readPriceChange({ direction: 'raise', percent: '7,5', brand: null })).toEqual({
      request: { percent: 7.5, brand: null },
    });
    expect(readPriceChange({ direction: 'lower', percent: '10', brand: 'NGK' })).toEqual({
      request: { percent: -10, brand: 'NGK' },
    });
    expect(readPriceChange({ direction: 'raise', percent: '1000', brand: null })).toEqual({
      request: { percent: 1000, brand: null },
    });
  });

  it.each([
    ['7.5', 7.5],
    ['7,5', 7.5],
    [' 7.25 ', 7.25],
    ['0.5', 0.5],
    [',5', 0.5],
  ])('takes a dot or a comma as the decimal mark: "%s" is %d', (percent, expected) => {
    expect(readPriceChange({ direction: 'raise', percent, brand: null })).toEqual({
      request: { percent: expected, brand: null },
    });
  });

  // "1.000" could be a thousand or one: it is asked again, never guessed.
  it.each(['1.000', '7,555', '7.5.5', '1.000,5', '7,', '-7', '7%', '1e2', 'siete'])(
    'refuses "%s" instead of guessing',
    (percent) => {
      const result = readPriceChange({ direction: 'raise', percent, brand: null });
      expect(result).toHaveProperty('error', expect.stringContaining('No entendemos'));
    }
  );

  it.each([
    ['raise', ''],
    ['raise', '0'],
    ['raise', '1001'],
    ['lower', '100'],
  ] as const)('refuses to %s by "%s"', (direction, percent) => {
    expect(readPriceChange({ direction, percent, brand: null })).toHaveProperty('error');
  });
});

it('says the percentage and the parts that will be used', () => {
  expect(describePriceChangeRequest({ percent: 7.5, brand: null })).toBe(
    'Subir 7,5 % a todos los repuestos'
  );
  expect(describePriceChangeRequest({ percent: -10, brand: 'NGK' })).toBe(
    'Bajar 10 % a los repuestos NGK'
  );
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
