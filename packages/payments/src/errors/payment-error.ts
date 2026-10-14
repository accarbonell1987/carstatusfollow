/**
 * Typed error hierarchy for the payments module.
 *
 * Adapters translate whatever their provider throws — an HTTP client error, an SDK
 * exception — into one of these before it leaves the adapter. The core never sees a raw
 * provider error, which is what lets a new provider be added without touching the core.
 *
 * `retryable` is not decoration: it decides whether a retry policy tries again or gives up.
 * Retrying a definitive rejection only burns provider quota.
 *
 * `code` is stable and is what callers match on. Messages change; codes are the contract.
 */
export type PaymentErrorCode =
  | 'PROVIDER_UNAVAILABLE'
  | 'PROVIDER_REJECTED'
  | 'INVALID_SIGNATURE'
  | 'PAYMENT_CONFIGURATION'
  | 'UNSUPPORTED_OPERATION'
  | 'INVALID_TRANSITION'
  | 'INVALID_MONEY'
  | 'AMOUNT_MISMATCH'
  | 'DUPLICATE_IDEMPOTENCY_KEY'
  | 'INTENT_NOT_FOUND'
  | 'CALLBACK_EXPIRED';

export abstract class PaymentError extends Error {
  abstract readonly code: PaymentErrorCode;
  /** Whether a retry policy should try the same operation again. */
  abstract readonly retryable: boolean;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** Network failure, timeout or 5xx. The operation may succeed if tried again. */
export class ProviderUnavailableError extends PaymentError {
  readonly code = 'PROVIDER_UNAVAILABLE' as const;
  readonly retryable = true;
}

/** The provider refused the charge. Trying again changes nothing. */
export class ProviderRejectedError extends PaymentError {
  readonly code = 'PROVIDER_REJECTED' as const;
  readonly retryable = false;
}

/** Signature missing or not matching. Never retried: a forged callback stays forged. */
export class InvalidSignatureError extends PaymentError {
  readonly code = 'INVALID_SIGNATURE' as const;
  readonly retryable = false;
}

/** Credentials missing or malformed. R11: this fails at startup, not at first charge. */
export class PaymentConfigurationError extends PaymentError {
  readonly code = 'PAYMENT_CONFIGURATION' as const;
  readonly retryable = false;
}

/** The provider does not implement this operation — refunds, typically. */
export class UnsupportedOperationError extends PaymentError {
  readonly code = 'UNSUPPORTED_OPERATION' as const;
  readonly retryable = false;
}

/** A state change the machine does not allow. §2.2: invalid transitions throw. */
export class InvalidTransitionError extends PaymentError {
  readonly code = 'INVALID_TRANSITION' as const;
  readonly retryable = false;
}

export class InvalidMoneyError extends PaymentError {
  readonly code = 'INVALID_MONEY' as const;
  readonly retryable = false;
}

/**
 * The provider reported an amount that does not match the intent.
 *
 * Never approved. A signature proves where the message came from; only the amount proves
 * what is being charged, and a mismatch means one of the two sides is wrong about money.
 */
export class AmountMismatchError extends PaymentError {
  readonly code = 'AMOUNT_MISMATCH' as const;
  readonly retryable = false;
}

/**
 * The unique index on the idempotency key rejected an insert.
 *
 * Raised by the repository from the database constraint, never from a prior lookup: two
 * concurrent callers both pass a check-then-insert and only the index stops them.
 */
export class DuplicateIdempotencyKeyError extends PaymentError {
  readonly code = 'DUPLICATE_IDEMPOTENCY_KEY' as const;
  readonly retryable = false;

  constructor(readonly idempotencyKey: string) {
    super(`An intent already exists for idempotency key "${idempotencyKey}".`);
  }
}

export class IntentNotFoundError extends PaymentError {
  readonly code = 'INTENT_NOT_FOUND' as const;
  readonly retryable = false;
}

/** The event is older than the accepted window — the shape a replay attack takes. */
export class CallbackExpiredError extends PaymentError {
  readonly code = 'CALLBACK_EXPIRED' as const;
  readonly retryable = false;
}
