/**
 * Persistence contract.
 *
 * The shape of this interface is what enforces §4.4. `createIntent` and `appendEvent` do not
 * take a "check first" helper — they attempt the write and throw when a unique index rejects
 * it. Two concurrent callers both pass a check-then-insert; only the index stops them, so the
 * index is where uniqueness has to live.
 *
 * An implementation that emulates the constraint in memory still has to honour that contract,
 * because the service is written against the contract, not against the database.
 */
import type { PaymentStatus, TransitionSource } from '../domain/payment-status';
import type { PaymentEvent, PaymentIntent, PaymentMetadata, PaymentEventKind  } from '../domain/types';

export interface NewIntent {
  readonly externalReference: string;
  readonly amount: bigint;
  readonly currency: string;
  readonly provider: string;
  readonly idempotencyKey: string;
  readonly metadata: PaymentMetadata;
  readonly expiresAt: Date | null;
}

export interface NewEvent {
  readonly intentId: string;
  readonly kind: PaymentEventKind;
  readonly fromStatus: PaymentStatus;
  readonly toStatus: PaymentStatus;
  readonly source: TransitionSource;
  readonly providerEventId: string | null;
  readonly rawPayload: unknown;
  readonly occurredAt: Date;
}

export interface PaymentRepository {
  /**
   * Inserts a new intent in `created`.
   *
   * Throws `DuplicateIdempotencyKeyError` when the unique index on `idempotencyKey` rejects
   * the row. The caller recovers by loading the existing intent — it must not pre-check.
   */
  createIntent(input: NewIntent): Promise<PaymentIntent>;

  findIntentById(id: string): Promise<PaymentIntent | null>;
  findIntentByIdempotencyKey(idempotencyKey: string): Promise<PaymentIntent | null>;
  findIntentByProviderReference(providerReference: string): Promise<PaymentIntent | null>;

  /** Records the provider's identifier once the charge exists on their side. */
  attachProviderReference(id: string, providerReference: string): Promise<PaymentIntent>;

  /**
   * Moves an intent to a new status.
   *
   * Validating the move is the service's job; this only writes. Keeping the machine out of
   * the repository is what stops a second implementation from disagreeing with the first.
   */
  updateStatus(id: string, status: PaymentStatus): Promise<PaymentIntent>;

  /**
   * Appends to the log.
   *
   * Throws `DuplicateIdempotencyKeyError` when the unique index on
   * `(intentId, providerEventId)` rejects the row — that is a redelivered callback, and it is
   * detected by the constraint rather than by looking first.
   */
  appendEvent(input: NewEvent): Promise<PaymentEvent>;

  /** Read-only. The log is append-only: nothing here updates or deletes a row. */
  listEvents(intentId: string): Promise<readonly PaymentEvent[]>;
}
