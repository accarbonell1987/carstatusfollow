import { describe, expect, it } from 'vitest';

import { formatMoney } from './money.js';

describe('formatMoney', () => {
  it('writes guaraníes without decimals and the symbol last', () => {
    expect(formatMoney(10000, 'PYG')).toBe('10.000 Gs');
    expect(formatMoney(1000, 'PYG')).toBe('1.000 Gs');
  });

  it('keeps two decimals with a comma for currencies that have cents', () => {
    expect(formatMoney(15000.5, 'ARS')).toBe('15.000,50 $');
  });

  it('falls back to the currency code when it has no symbol', () => {
    expect(formatMoney(10, 'CLP')).toBe('10 CLP');
  });
});
