import { describe, expect, it } from 'vitest';

import { formatMoney, parseMoneyInput } from './money';

describe('formatMoney', () => {
  it('writes pesos the Argentine way', () => {
    expect(formatMoney(15000.5, 'ARS').replace(/\s/g, ' ')).toBe('$ 15.000,50');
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
