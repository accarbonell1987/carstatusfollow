/**
 * The domain vocabulary.
 *
 * Nothing here names an order, a cart, a product or a customer. The module's unit of work is
 * an intent to move an amount of money, identified outward by an opaque reference the module
 * never interprets. That is the single rule that decides whether this package stays portable.
 */
import type { PaymentStatus, TransitionSource } from './payment-status';

/**
 * Opaque data the caller attaches and gets back untouched.
 *
 * Values are limited to primitives so the module never has to reason about a nested shape it
 * does not own, and so it can be persisted as JSON without surprises.
 */
export type PaymentMetadata = Readonly<Record<string, string | number | boolean | null>>;

export interface PaymentIntent {
  readonly id: string;
  /**
   * Whatever the application uses to reconcile — an order id, a booking code, an invoice
   * number. The module stores it, returns it, and never parses it.
   */
  readonly externalReference: string;
  /** Integer, in the currency's minor unit. Never a float. */
  readonly amount: bigint;
  readonly currency: string;
  readonly status: PaymentStatus;
  /** Which adapter is handling it. */
  readonly provider: string;
  /** The identifier on the provider's side, once it exists. */
  readonly providerReference: string | null;
  readonly idempotencyKey: string;
  readonly expiresAt: Date | null;
  readonly metadata: PaymentMetadata;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/**
 * What a row in the append-only log represents.
 *
 * Not every row is a state change: a redelivered or out-of-order callback records the fact
 * that it arrived and was discarded. Those rows are the difference between "nothing happened"
 * and "we know why nothing happened", which is what you need at 3am.
 */
export const PAYMENT_EVENT_KINDS = [
  'transition',
  'redelivery',
  'out_of_order',
  'rejected_signature',
  'amount_mismatch',
] as const;

export type PaymentEventKind = (typeof PAYMENT_EVENT_KINDS)[number];

export interface PaymentEvent {
  readonly id: string;
  readonly intentId: string;
  readonly kind: PaymentEventKind;
  readonly fromStatus: PaymentStatus;
  readonly toStatus: PaymentStatus;
  readonly source: TransitionSource;
  /**
   * The provider's own event identifier, when it supplies one. Unique per intent in the
   * database, which is what makes duplicate delivery detectable without a prior lookup.
   */
  readonly providerEventId: string | null;
  /** The raw provider payload, stored before anything is done with it. */
  readonly rawPayload: unknown;
  readonly occurredAt: Date;
}

/** What the caller supplies to start a charge. */
export interface CreateIntentInput {
  readonly externalReference: string;
  readonly amount: bigint;
  readonly currency: string;
  /** Required. Repeating it returns the existing intent instead of charging twice. */
  readonly idempotencyKey: string;
  readonly metadata?: PaymentMetadata;
  readonly expiresAt?: Date;
}

/** What the caller gets back: the intent, plus where to send the buyer. */
export interface CreateIntentResult {
  readonly intent: PaymentIntent;
  /** Absent for providers that need no redirection, such as `manual`. */
  readonly redirectUrl: string | null;
  /**
   * True when this call returned an intent that already existed. The caller usually does not
   * care, but it makes the idempotent path observable in tests and logs.
   */
  readonly reused: boolean;
}

/** The outcome of handling one inbound callback. */
export interface CallbackResult {
  readonly intent: PaymentIntent;
  /** What the module did with it, which is exactly what gets recorded in the log. */
  readonly outcome: PaymentEventKind;
  /** True when the callback moved the intent to a new state. */
  readonly changed: boolean;
}
