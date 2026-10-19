import { describe, expect, it } from 'vitest';

import { formatMoney, getCurrencyDecimals, parseMoneyInput } from './money';
import { formatNumberTyping } from './number-typing';

describe('formatMoney', () => {
  it('writes guaraníes without decimals and the symbol last', () => {
    expect(formatMoney(10000, 'PYG')).toBe('10.000 Gs');
    expect(formatMoney(1500000, 'PYG')).toBe('1.500.000 Gs');
    expect(formatMoney(1000, 'PYG')).toBe('1.000 Gs');
  });

  it('keeps two decimals with a comma for currencies that have cents', () => {
    expect(formatMoney(15000.5, 'ARS')).toBe('15.000,50 $');
    expect(formatMoney(0, 'USD')).toBe('0,00 US$');
  });

  it('falls back to the currency code when it has no symbol', () => {
    expect(formatMoney(10, 'CLP')).toBe('10 CLP');
  });
});

describe('parseMoneyInput', () => {
  it('accepts a decimal comma or point', () => {
    expect(parseMoneyInput('1500,50')).toBe(1500.5);
    expect(parseMoneyInput(' 1500.5 ')).toBe(1500.5);
  });

  it('accepts dots as thousands separators', () => {
    expect(parseMoneyInput('15.000,50')).toBe(15000.5);
    expect(parseMoneyInput('1.500.000')).toBe(1500000);
  });

  it('treats blank as zero', () => {
    expect(parseMoneyInput('')).toBe(0);
  });

  it('rejects text, negatives and extra decimals', () => {
    expect(parseMoneyInput('quince')).toBeNull();
    expect(parseMoneyInput('-5')).toBeNull();
    expect(parseMoneyInput('1,505')).toBeNull();
  });
});

describe('getCurrencyDecimals', () => {
  it('gives no decimals to guaraníes and two to pesos', () => {
    expect(getCurrencyDecimals('PYG')).toBe(0);
    expect(getCurrencyDecimals('ARS')).toBe(2);
  });

  it('gives a typed price that reads back with parseMoneyInput', () => {
    expect(parseMoneyInput(formatNumberTyping('1500000', getCurrencyDecimals('PYG')))).toBe(
      1500000
    );
    expect(parseMoneyInput(formatNumberTyping('15000,5', getCurrencyDecimals('ARS')))).toBe(
      15000.5
    );
  });
});
