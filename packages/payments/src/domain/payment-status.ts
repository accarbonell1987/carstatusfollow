/**
 * The state machine.
 *
 * It lives here and not in an adapter. An adapter reports a fact — "the provider says this
 * charge was approved" — and this module decides whether that fact is a legal move. Putting
 * the decision in the adapter means every new provider gets to reinvent the rules, and one
 * of them eventually gets them wrong.
 *
 *                   ┌──────────▶ approved ──────▶ refunded
 *                   │                │
 *  created ──▶ pending ──────────────┼──▶ partially_refunded
 *                   │                │
 *                   ├──────────▶ rejected
 *                   └──────────▶ expired
 */
import { InvalidTransitionError } from '../errors/payment-error';

export const PAYMENT_STATUSES = [
  'created',
  'pending',
  'approved',
  'rejected',
  'expired',
  'refunded',
  'partially_refunded',
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/**
 * Where the transition came from. Kept on every event row so a strange intent can be
 * reconstructed later: a state reached by `manual` reads very differently from one reached
 * by `callback`.
 */
export const TRANSITION_SOURCES = ['api', 'callback', 'reconciliation', 'manual'] as const;

export type TransitionSource = (typeof TRANSITION_SOURCES)[number];

/**
 * Legal moves. Anything absent from this table throws.
 *
 * `partially_refunded → refunded` is included because refunding the remainder is the only
 * sensible continuation of a partial refund; leaving it out would make the module unable to
 * represent a case its own state enum already admits.
 */
const ALLOWED_TRANSITIONS: Readonly<Record<PaymentStatus, readonly PaymentStatus[]>> = {
  created: ['pending'],
  pending: ['approved', 'rejected', 'expired'],
  approved: ['refunded', 'partially_refunded'],
  partially_refunded: ['refunded'],
  rejected: [],
  expired: [],
  refunded: [],
};

/**
 * States that end the charge. Only `approved` continues, and only into a refund.
 *
 * This is the set the out-of-order rule protects: once a charge is settled, a late callback
 * reporting an earlier state must not walk it backwards.
 */
const CHARGE_TERMINAL: readonly PaymentStatus[] = ['approved', 'rejected', 'expired'];

export function isChargeTerminal(status: PaymentStatus): boolean {
  return CHARGE_TERMINAL.includes(status);
}

export function canTransition(from: PaymentStatus, to: PaymentStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

/**
 * Whether an incoming event is a late straggler rather than an illegal move.
 *
 * The distinction matters because the two are handled differently: an out-of-order event is
 * recorded and discarded (§4.3), while a genuinely invalid transition throws (§2.2). A
 * `pending` arriving after `approved` is the former — the provider retried an old webhook,
 * nothing is wrong, and the terminal state simply stands.
 */
export function isOutOfOrder(current: PaymentStatus, incoming: PaymentStatus): boolean {
  if (!isChargeTerminal(current) && current !== 'refunded' && current !== 'partially_refunded') {
    return false;
  }

  // Repeating the state we are already in, or reporting an earlier one, is a straggler.
  return incoming === current || !canTransition(current, incoming);
}

export function assertTransition(from: PaymentStatus, to: PaymentStatus): void {
  if (!canTransition(from, to)) {
    const allowed = ALLOWED_TRANSITIONS[from];
    const detail = allowed.length > 0 ? allowed.join(', ') : 'nothing — it is a terminal state';

    throw new InvalidTransitionError(
      `Cannot move a payment from "${from}" to "${to}". From "${from}" the only legal moves are: ${detail}.`
    );
  }
}

/** Every legal move, for tests and for documentation that cannot drift from the code. */
export function allowedTransitionsFrom(status: PaymentStatus): readonly PaymentStatus[] {
  return ALLOWED_TRANSITIONS[status];
}
