/**
 * The core.
 *
 * Everything that decides lives here: whether a transition is legal, whether a callback is a
 * redelivery, whether an amount may be approved. Adapters report facts; this applies the
 * rules. That split is what lets a new provider be added by writing one adapter.
 */
import { createMoney, isSameMoney } from '../domain/money';
import { assertTransition, isOutOfOrder } from '../domain/payment-status';
import type { PaymentStatus, TransitionSource } from '../domain/payment-status';
import type {
  CallbackResult,
  CreateIntentInput,
  CreateIntentResult,
  PaymentEventKind,
  PaymentIntent,
} from '../domain/types';
import { DuplicateIdempotencyKeyError, IntentNotFoundError } from '../errors/payment-error';
import type { PaymentAnalyticsEventName, PaymentAnalyticsPort } from '../ports/analytics-port';
import type { PaymentProvider, ProviderEvent, RawCallback } from '../ports/payment-provider';
import { redactSecrets } from '../redaction';
import type { PaymentRepository } from '../repository/payment-repository';

export interface Clock {
  now(): Date;
}

export interface PaymentServiceOptions {
  readonly repository: PaymentRepository;
  readonly provider: PaymentProvider;
  readonly analytics: PaymentAnalyticsPort;
  readonly clock?: Clock;
}

/** Maps a provider-reported status onto the module's vocabulary for the analytics event. */
const ANALYTICS_FOR_STATUS: Partial<Record<PaymentStatus, PaymentAnalyticsEventName>> = {
  approved: 'payment_approved',
  rejected: 'payment_rejected',
  expired: 'payment_expired',
  refunded: 'payment_refunded',
  partially_refunded: 'payment_refunded',
};

export interface PaymentService {
  createIntent(input: CreateIntentInput): Promise<CreateIntentResult>;
  handleCallback(raw: RawCallback): Promise<CallbackResult>;
  getIntent(id: string): Promise<PaymentIntent>;
  /** Reconciliation: asks the provider what happened and applies it. */
  refreshStatus(id: string): Promise<CallbackResult>;
  /** For providers with no external confirmation — an operator settles it. §7, `manual`. */
  settleManually(id: string, status: 'approved' | 'rejected', actor: string): Promise<CallbackResult>;
}

export function createPaymentService(options: PaymentServiceOptions): PaymentService {
  const { repository, provider, analytics } = options;
  const clock = options.clock ?? { now: (): Date => new Date() };

  function elapsedMs(intent: PaymentIntent): number {
    return clock.now().getTime() - intent.createdAt.getTime();
  }

  function emit(name: PaymentAnalyticsEventName, intent: PaymentIntent, withDuration = true): void {
    void analytics.track({
      name,
      provider: intent.provider,
      currency: intent.currency,
      amount: intent.amount,
      ...(withDuration ? { durationMs: elapsedMs(intent) } : {}),
    });
  }

  /**
   * Writes one row and moves the intent, in that order.
   *
   * The log row goes in first so the provider's payload survives even if the status write
   * fails: an intent stuck in the wrong state with its evidence recorded is recoverable, the
   * same intent with no evidence is a guess.
   */
  async function record(
    intent: PaymentIntent,
    kind: PaymentEventKind,
    toStatus: PaymentStatus,
    source: TransitionSource,
    providerEventId: string | null,
    rawPayload: unknown,
    occurredAt: Date
  ): Promise<PaymentIntent> {
    await repository.appendEvent({
      intentId: intent.id,
      kind,
      fromStatus: intent.status,
      toStatus,
      source,
      providerEventId,
      // §8: the provider decides the shape of its payload, so the module does not trust it.
      // A gateway that echoes back a signature or an API key would otherwise put a live
      // credential into a row this module wrote, and from there into whatever reads the table.
      // Censored here rather than at each call site: a rule that depends on remembering is
      // not a rule.
      rawPayload: redactSecrets(rawPayload),
      occurredAt,
    });

    if (kind !== 'transition') {
      return intent;
    }

    assertTransition(intent.status, toStatus);

    return repository.updateStatus(intent.id, toStatus);
  }

  /**
   * Decides what to do with a verified provider event, and does it.
   *
   * Shared by the callback path, reconciliation and manual settlement so all three obey the
   * same machine — §2.2 puts the machine in the module precisely so there is only one.
   */
  async function apply(
    intent: PaymentIntent,
    event: ProviderEvent,
    source: TransitionSource,
    confirmAmountWithProvider: boolean
  ): Promise<CallbackResult> {
    const incoming = event.status as PaymentStatus;

    // A straggler: the charge already settled and this reports something earlier. §4.3 says
    // record it and discard it — the terminal state does not walk backwards.
    if (isOutOfOrder(intent.status, incoming)) {
      const unchanged = await record(
        intent,
        'out_of_order',
        intent.status,
        source,
        event.providerEventId,
        event.raw,
        event.occurredAt
      );

      return { intent: unchanged, outcome: 'out_of_order', changed: false };
    }

    if (incoming === 'approved') {
      const claimed = createMoney(event.amount, event.currency);
      const expected = createMoney(intent.amount, intent.currency);

      // The signature proves where the message came from. Only the amount proves what is
      // being charged, so a disagreement is never approved.
      let amountAgrees = isSameMoney(claimed, expected);

      if (amountAgrees && confirmAmountWithProvider && intent.providerReference !== null) {
        const confirmed = await provider.getStatus(intent.providerReference);
        amountAgrees = isSameMoney(createMoney(confirmed.amount, confirmed.currency), expected);
      }

      if (!amountAgrees) {
        // Recorded and refused rather than thrown: the caller should acknowledge the webhook
        // so the provider stops retrying, while an operator looks at a real discrepancy.
        const unchanged = await record(
          intent,
          'amount_mismatch',
          intent.status,
          source,
          event.providerEventId,
          event.raw,
          event.occurredAt
        );

        return { intent: unchanged, outcome: 'amount_mismatch', changed: false };
      }
    }

    const moved = await record(
      intent,
      'transition',
      incoming,
      source,
      event.providerEventId,
      event.raw,
      event.occurredAt
    );

    const analyticsEvent = ANALYTICS_FOR_STATUS[incoming];

    if (analyticsEvent !== undefined) {
      emit(analyticsEvent, moved);
    }

    return { intent: moved, outcome: 'transition', changed: true };
  }

  async function loadIntent(id: string): Promise<PaymentIntent> {
    const intent = await repository.findIntentById(id);

    if (intent === null) {
      throw new IntentNotFoundError(`No payment intent with id "${id}".`);
    }

    return intent;
  }

  return {
    async createIntent(input: CreateIntentInput): Promise<CreateIntentResult> {
      // Validates the shape of the money before anything is written.
      createMoney(input.amount, input.currency);

      let intent: PaymentIntent;

      try {
        intent = await repository.createIntent({
          externalReference: input.externalReference,
          amount: input.amount,
          currency: input.currency,
          provider: provider.name,
          idempotencyKey: input.idempotencyKey,
          metadata: input.metadata ?? {},
          expiresAt: input.expiresAt ?? null,
        });
      } catch (error) {
        // §4.1 and §4.4: the unique index is what detects the repeat, not a prior lookup.
        // Two concurrent callers both pass a check-then-insert; only the constraint stops
        // them, and the loser lands here.
        if (!(error instanceof DuplicateIdempotencyKeyError)) {
          throw error;
        }

        const existing = await repository.findIntentByIdempotencyKey(input.idempotencyKey);

        if (existing === null) {
          throw error;
        }

        // The provider is deliberately not called: that is the whole point of the key.
        return { intent: existing, redirectUrl: null, reused: true };
      }

      emit('payment_intent_created', intent, false);

      const charge = await provider.createCharge({
        intentId: intent.id,
        externalReference: intent.externalReference,
        amount: intent.amount,
        currency: intent.currency,
        metadata: intent.metadata,
        expiresAt: intent.expiresAt,
      });

      const withReference = await repository.attachProviderReference(intent.id, charge.providerReference);

      const pending = await record(
        withReference,
        'transition',
        'pending',
        'api',
        null,
        { providerReference: charge.providerReference },
        clock.now()
      );

      if (charge.redirectUrl !== null) {
        emit('payment_redirected', pending);
      }

      return { intent: pending, redirectUrl: charge.redirectUrl, reused: false };
    },

    async handleCallback(raw: RawCallback): Promise<CallbackResult> {
      // Throws on a bad signature or a stale event before anything is trusted or written.
      const event = await provider.parseCallback(raw);

      const intent = await repository.findIntentByProviderReference(event.providerReference);

      if (intent === null) {
        throw new IntentNotFoundError(
          `No payment intent for provider reference "${event.providerReference}".`
        );
      }

      emit('payment_callback_received', intent);

      try {
        return await apply(intent, event, 'callback', true);
      } catch (error) {
        // §4.2: the same event delivered twice produces the same result. The unique index on
        // (intentId, providerEventId) is what recognises it — no prior lookup, so two
        // concurrent deliveries cannot both slip through.
        if (error instanceof DuplicateIdempotencyKeyError) {
          return { intent, outcome: 'redelivery', changed: false };
        }

        throw error;
      }
    },

    getIntent(id: string): Promise<PaymentIntent> {
      return loadIntent(id);
    },

    async refreshStatus(id: string): Promise<CallbackResult> {
      const intent = await loadIntent(id);

      if (intent.providerReference === null) {
        throw new IntentNotFoundError(
          `Payment intent "${id}" has no provider reference yet; there is nothing to reconcile.`
        );
      }

      const status = await provider.getStatus(intent.providerReference);

      return apply(
        intent,
        {
          providerReference: status.providerReference,
          // Reconciliation has no provider event id, so it never collides with a callback row.
          providerEventId: null,
          status: status.status,
          amount: status.amount,
          currency: status.currency,
          occurredAt: clock.now(),
          raw: status,
        },
        'reconciliation',
        // Already came from the provider; asking again would prove nothing.
        false
      );
    },

    async settleManually(
      id: string,
      status: 'approved' | 'rejected',
      actor: string
    ): Promise<CallbackResult> {
      const intent = await loadIntent(id);

      return apply(
        intent,
        {
          providerReference: intent.providerReference ?? intent.id,
          providerEventId: null,
          status,
          amount: intent.amount,
          currency: intent.currency,
          occurredAt: clock.now(),
          // The operator is recorded: a manual settlement has to be attributable.
          raw: { settledBy: actor },
        },
        'manual',
        false
      );
    },
  };
}
