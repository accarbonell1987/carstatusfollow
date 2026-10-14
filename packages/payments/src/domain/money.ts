/**
 * Money as an exact integer in the currency's minor unit.
 *
 * `bigint`, not `number`: a JavaScript number is a float64 even when it holds an integer,
 * so arithmetic on it is floating-point arithmetic by definition. `bigint` makes the rule
 * "no floating point touches money" checkable rather than merely intended.
 *
 * The other trap this file exists to prevent: **the guaraní has no decimal places.** Its
 * minor unit is 1, not 0.01. A module written for a two-decimal market multiplies by 100
 * everywhere and produces amounts a hundred times too large in Paraguay. That is why the
 * number of decimals is data per currency, never a constant.
 */
import { InvalidMoneyError } from '../errors/payment-error';

/** How many decimal places a currency exposes. Data, not a constant. */
export type CurrencyDecimals = Readonly<Record<string, number>>;

/**
 * Defaults for the currencies in play. Extend through configuration rather than by editing
 * this object — a client in another market brings its own.
 */
export const DEFAULT_CURRENCY_DECIMALS: CurrencyDecimals = {
  PYG: 0,
  USD: 2,
  BRL: 2,
};

export interface Money {
  /** Integer amount in the currency's minor unit. */
  readonly amount: bigint;
  /** ISO 4217 code. */
  readonly currency: string;
}

const ISO_4217 = /^[A-Z]{3}$/;

export function createMoney(amount: bigint, currency: string): Money {
  if (!ISO_4217.test(currency)) {
    throw new InvalidMoneyError(`Currency must be a three-letter ISO 4217 code, received "${currency}".`);
  }

  if (amount < 0n) {
    throw new InvalidMoneyError(`Amount must not be negative, received ${amount.toString()}.`);
  }

  return { amount, currency };
}

/**
 * Parses an amount that arrived as a string or a number.
 *
 * A non-integer `number` is rejected rather than rounded: a fractional minor unit means the
 * caller already did floating-point arithmetic somewhere upstream, and silently rounding it
 * would bury the bug instead of surfacing it.
 */
export function parseAmount(value: string | number | bigint): bigint {
  if (typeof value === 'bigint') {
    return value;
  }

  if (typeof value === 'number') {
    if (!Number.isInteger(value)) {
      throw new InvalidMoneyError(
        `Amount must be an integer in the currency's minor unit, received ${String(value)}. A fractional value means floating-point arithmetic happened upstream.`
      );
    }

    if (!Number.isSafeInteger(value)) {
      throw new InvalidMoneyError(`Amount ${String(value)} exceeds the safe integer range; pass a string or bigint.`);
    }

    return BigInt(value);
  }

  if (!/^-?\d+$/.test(value)) {
    throw new InvalidMoneyError(`Amount must be an integer string, received "${value}".`);
  }

  return BigInt(value);
}

/** Same currency and same exact amount. Used to refuse a callback that disagrees on price. */
export function isSameMoney(left: Money, right: Money): boolean {
  return left.currency === right.currency && left.amount === right.amount;
}

export function isZero(money: Money): boolean {
  return money.amount === 0n;
}

/** Adds two amounts of the same currency. Mixing currencies is a bug, not a conversion. */
export function addMoney(left: Money, right: Money): Money {
  if (left.currency !== right.currency) {
    throw new InvalidMoneyError(
      `Cannot add ${left.currency} to ${right.currency}. This module does not convert currencies.`
    );
  }

  return { amount: left.amount + right.amount, currency: left.currency };
}

/** Subtracts, refusing to go negative — a refund can never exceed what was charged. */
export function subtractMoney(left: Money, right: Money): Money {
  if (left.currency !== right.currency) {
    throw new InvalidMoneyError(
      `Cannot subtract ${right.currency} from ${left.currency}. This module does not convert currencies.`
    );
  }

  if (right.amount > left.amount) {
    throw new InvalidMoneyError(
      `Cannot subtract ${right.amount.toString()} from ${left.amount.toString()}: the result would be negative.`
    );
  }

  return { amount: left.amount - right.amount, currency: left.currency };
}

/**
 * How many decimal places this currency uses.
 *
 * Throws for an unknown currency instead of assuming two, because assuming two is exactly
 * the bug this module is written to avoid.
 */
export function decimalsFor(currency: string, decimals: CurrencyDecimals = DEFAULT_CURRENCY_DECIMALS): number {
  const value = decimals[currency];

  if (value === undefined) {
    throw new InvalidMoneyError(
      `No decimal configuration for currency "${currency}". Declare it rather than letting the module guess.`
    );
  }

  return value;
}

/**
 * Renders the minor-unit integer as a plain decimal string.
 *
 * Deliberately not localised: §3 puts presentation formatting in the client profile, not
 * here. This exists for logs and for tests that need to read an amount.
 */
export function toDecimalString(money: Money, decimals: CurrencyDecimals = DEFAULT_CURRENCY_DECIMALS): string {
  const places = decimalsFor(money.currency, decimals);

  if (places === 0) {
    return money.amount.toString();
  }

  const divisor = 10n ** BigInt(places);
  const whole = money.amount / divisor;
  const fraction = money.amount % divisor;

  return `${whole.toString()}.${fraction.toString().padStart(places, '0')}`;
}
