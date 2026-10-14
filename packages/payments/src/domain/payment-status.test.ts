import { describe, expect, it } from 'vitest';

import { InvalidTransitionError } from '../errors/payment-error';

import {
  allowedTransitionsFrom,
  assertTransition,
  canTransition,
  isChargeTerminal,
  isOutOfOrder,
  PAYMENT_STATUSES,
} from './payment-status';
import type { PaymentStatus } from './payment-status';

/** Every move the machine is supposed to allow, listed independently of the implementation. */
const VALID: readonly (readonly [PaymentStatus, PaymentStatus])[] = [
  ['created', 'pending'],
  ['pending', 'approved'],
  ['pending', 'rejected'],
  ['pending', 'expired'],
  ['approved', 'refunded'],
  ['approved', 'partially_refunded'],
  ['partially_refunded', 'refunded'],
];

describe('valid transitions', () => {
  it.each(VALID)('allows %s → %s', (from, to) => {
    expect(canTransition(from, to)).toBe(true);
    expect(() => { assertTransition(from, to); }).not.toThrow();
  });
});

describe('invalid transitions', () => {
  /** The complement of VALID across the whole state space — nothing hand-picked. */
  const invalid = PAYMENT_STATUSES.flatMap((from) =>
    PAYMENT_STATUSES.filter(
      (to) => !VALID.some(([validFrom, validTo]) => validFrom === from && validTo === to)
    ).map((to) => [from, to] as const)
  );

  it.each(invalid)('throws on %s → %s', (from, to) => {
    expect(canTransition(from, to)).toBe(false);
    expect(() => { assertTransition(from, to); }).toThrowError(InvalidTransitionError);
  });

  it('covers the whole state space, so nothing was quietly left untested', () => {
    expect(invalid.length + VALID.length).toBe(PAYMENT_STATUSES.length ** 2);
  });

  it('names the legal moves in the message, so the failure explains itself', () => {
    expect(() => { assertTransition('created', 'approved'); }).toThrowError(/only legal moves are: pending/);
  });

  it('says a terminal state is terminal rather than listing nothing', () => {
    expect(() => { assertTransition('rejected', 'approved'); }).toThrowError(/terminal state/);
  });
});

describe('terminal states', () => {
  it.each(['approved', 'rejected', 'expired'] as const)('%s ends the charge', (status) => {
    expect(isChargeTerminal(status)).toBe(true);
  });

  it.each(['created', 'pending'] as const)('%s does not', (status) => {
    expect(isChargeTerminal(status)).toBe(false);
  });

  it('lets only approved continue, and only into a refund', () => {
    expect(allowedTransitionsFrom('approved')).toEqual(['refunded', 'partially_refunded']);
    expect(allowedTransitionsFrom('rejected')).toEqual([]);
    expect(allowedTransitionsFrom('expired')).toEqual([]);
  });
});

describe('out-of-order detection', () => {
  it('treats a pending arriving after approved as a straggler, not an error', () => {
    // The provider retried an old webhook. Nothing is wrong; the terminal state stands.
    expect(isOutOfOrder('approved', 'pending')).toBe(true);
  });

  it('treats a repeat of the current terminal state as a straggler', () => {
    expect(isOutOfOrder('approved', 'approved')).toBe(true);
  });

  it('does not treat a refund after approval as out of order', () => {
    expect(isOutOfOrder('approved', 'refunded')).toBe(false);
  });

  it('does not fire while the charge is still open', () => {
    expect(isOutOfOrder('pending', 'approved')).toBe(false);
    expect(isOutOfOrder('created', 'pending')).toBe(false);
  });
});
