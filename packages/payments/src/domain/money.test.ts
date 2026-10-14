import { describe, expect, it } from 'vitest';

import { InvalidMoneyError } from '../errors/payment-error';

import {
  addMoney,
  createMoney,
  decimalsFor,
  isSameMoney,
  parseAmount,
  subtractMoney,
  toDecimalString,
} from './money';

describe('currency decimals are data, not a constant', () => {
  it('gives the guaraní zero decimals', () => {
    expect(decimalsFor('PYG')).toBe(0);
  });

  it('gives the dollar and the real two', () => {
    expect(decimalsFor('USD')).toBe(2);
    expect(decimalsFor('BRL')).toBe(2);
  });

  it('refuses an unknown currency instead of assuming two', () => {
    // Assuming two is the exact bug this module exists to avoid.
    expect(() => decimalsFor('JPY')).toThrowError(InvalidMoneyError);
  });

  it('accepts an overriding table, so another market brings its own', () => {
    expect(decimalsFor('JPY', { JPY: 0 })).toBe(0);
  });
});

describe('zero-decimal arithmetic (PYG)', () => {
  it('treats the minor unit as 1, not 1/100', () => {
    const price = createMoney(150_000n, 'PYG');

    // 150.000 guaraníes is 150000 minor units — not 15.000.000.
    expect(toDecimalString(price)).toBe('150000');
  });

  it('adds without introducing a fraction', () => {
    const total = addMoney(createMoney(150_000n, 'PYG'), createMoney(25_000n, 'PYG'));

    expect(total.amount).toBe(175_000n);
    expect(toDecimalString(total)).toBe('175000');
  });
});

describe('two-decimal arithmetic (USD)', () => {
  it('renders minor units with the decimal point in the right place', () => {
    expect(toDecimalString(createMoney(1999n, 'USD'))).toBe('19.99');
  });

  it('pads a fraction shorter than the decimal count', () => {
    expect(toDecimalString(createMoney(1905n, 'USD'))).toBe('19.05');
  });

  it('is exact where floating point is not', () => {
    // 0.1 + 0.2 !== 0.3 in float64. In minor units it is simply 10 + 20 === 30.
    const sum = addMoney(createMoney(10n, 'USD'), createMoney(20n, 'USD'));

    expect(sum.amount).toBe(30n);
    expect(toDecimalString(sum)).toBe('0.30');
  });
});

describe('createMoney', () => {
  it('rejects a currency that is not ISO 4217', () => {
    expect(() => createMoney(100n, 'guaraní')).toThrowError(InvalidMoneyError);
  });

  it('rejects a negative amount', () => {
    expect(() => createMoney(-1n, 'PYG')).toThrowError(InvalidMoneyError);
  });
});

describe('parseAmount', () => {
  it('accepts an integer number', () => {
    expect(parseAmount(150_000)).toBe(150_000n);
  });

  it('accepts an integer string, which is how amounts survive JSON', () => {
    expect(parseAmount('150000')).toBe(150_000n);
  });

  it('rejects a fractional number rather than rounding it', () => {
    // A fraction means floating-point arithmetic already happened upstream. Rounding here
    // would bury that instead of surfacing it.
    expect(() => parseAmount(19.99)).toThrowError(InvalidMoneyError);
  });

  it('rejects an amount beyond the safe integer range', () => {
    expect(() => parseAmount(Number.MAX_SAFE_INTEGER + 2)).toThrowError(InvalidMoneyError);
  });
});

describe('comparison and subtraction', () => {
  it('treats same amount in different currencies as different money', () => {
    expect(isSameMoney(createMoney(100n, 'USD'), createMoney(100n, 'PYG'))).toBe(false);
  });

  it('refuses to add across currencies instead of converting', () => {
    expect(() => addMoney(createMoney(1n, 'USD'), createMoney(1n, 'PYG'))).toThrowError(InvalidMoneyError);
  });

  it('refuses a refund larger than the charge', () => {
    expect(() => subtractMoney(createMoney(100n, 'USD'), createMoney(101n, 'USD'))).toThrowError(
      InvalidMoneyError
    );
  });
});
