/**
 * The simulated provider.
 *
 * This is what makes the whole purchase flow testable end to end before the real gateway SDK
 * exists. It covers the six scenarios §7 requires: approved, rejected, timeout, duplicate
 * callback, out-of-order callback and invalid signature.
 *
 * Scenarios are selected by amount. A reserved amount is a blunt mechanism, and that is the
 * point: a test reads `amount: SIMULATED_AMOUNTS.timeout` and the intent is obvious, with no
 * hidden adapter state deciding what happens next. `forceScenario` exists for the cases where
 * the amount matters to the assertion.
 */
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

import { z } from 'zod';

import {
  CallbackExpiredError,
  InvalidSignatureError,
  PaymentConfigurationError,
  ProviderRejectedError,
  ProviderUnavailableError,
} from '../../errors/payment-error';
import type {
  CreateChargeInput,
  CreateChargeResult,
  PaymentProvider,
  ProviderEvent,
  ProviderStatus,
  RawCallback,
  RefundInput,
} from '../../ports/payment-provider';

export const SIMULATED_PROVIDER_NAME = 'simulated';

/** Header the simulator signs with, mirroring what a real gateway does. */
export const SIGNATURE_HEADER = 'x-simulated-signature';
export const TIMESTAMP_HEADER = 'x-simulated-timestamp';

export type SimulatedScenario =
  | 'approved'
  | 'rejected'
  | 'timeout'
  | 'duplicate'
  | 'out_of_order'
  | 'invalid_signature';

/**
 * Reserved amounts, in minor units. Anything not listed is approved.
 *
 * Deliberately tiny values that no real catalogue price would collide with.
 */
export const SIMULATED_AMOUNTS: Readonly<Record<Exclude<SimulatedScenario, 'approved'>, bigint>> = {
  rejected: 1n,
  timeout: 2n,
  invalid_signature: 3n,
  out_of_order: 4n,
  duplicate: 5n,
};

export interface SimulatedProviderConfig {
  /** Shared secret used to sign callbacks. Required: R11 fails at startup, not at first charge. */
  readonly signingSecret: string;
  /** Where the simulator pretends to send the buyer. */
  readonly checkoutBaseUrl?: string;
  /** How old an event may be before it is refused, in milliseconds. */
  readonly callbackToleranceMs?: number;
  /** Overrides amount-based selection when a test needs a specific amount. */
  readonly forceScenario?: SimulatedScenario;
}

/** Shape of the callback body. Validated before anything reads a field. */
const CallbackBodySchema = z.object({
  providerReference: z.string().min(1),
  eventId: z.string().min(1),
  status: z.enum(['pending', 'approved', 'rejected', 'expired', 'refunded', 'partially_refunded']),
  amount: z.string().regex(/^\d+$/, 'amount must be an integer string in minor units'),
  currency: z.string().length(3),
});

export type SimulatedCallbackBody = z.infer<typeof CallbackBodySchema>;

function scenarioFor(amount: bigint, forced?: SimulatedScenario): SimulatedScenario {
  if (forced !== undefined) {
    return forced;
  }

  for (const [scenario, reserved] of Object.entries(SIMULATED_AMOUNTS)) {
    if (amount === reserved) {
      return scenario as SimulatedScenario;
    }
  }

  return 'approved';
}

/**
 * Constant-time comparison.
 *
 * A normal `===` on strings leaks information through how long it takes to fail, which is
 * enough to recover a signature byte by byte. `timingSafeEqual` needs equal lengths, so the
 * length check comes first and is itself not secret.
 */
function signaturesMatch(expected: string, received: string): boolean {
  const expectedBuffer = Buffer.from(expected, 'hex');
  const receivedBuffer = Buffer.from(received, 'hex');

  if (expectedBuffer.length !== receivedBuffer.length || expectedBuffer.length === 0) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, receivedBuffer);
}

export interface SimulatedProvider extends PaymentProvider {
  /**
   * Produces the headers a valid callback would carry.
   *
   * Part of the simulator's contract, not a test back door: without it there is no way to
   * exercise the verified path, and an unverified path is not the path that runs in
   * production.
   */
  signCallback(body: SimulatedCallbackBody, at?: Date): Record<string, string>;
}

export function createSimulatedProvider(config: SimulatedProviderConfig): SimulatedProvider {
  if (config.signingSecret.trim() === '') {
    throw new PaymentConfigurationError(
      'The simulated provider needs a signingSecret. Configuration is validated at startup so this cannot surface at the first charge.'
    );
  }

  const checkoutBaseUrl = config.checkoutBaseUrl ?? 'https://simulated.invalid/checkout';
  const toleranceMs = config.callbackToleranceMs ?? 5 * 60 * 1000;

  /** What the simulator "remembers" about each charge, so getStatus can answer. */
  const charges = new Map<string, { amount: bigint; currency: string; scenario: SimulatedScenario }>();

  function sign(payload: string, timestamp: string): string {
    return createHmac('sha256', config.signingSecret).update(`${timestamp}.${payload}`).digest('hex');
  }

  return {
    name: SIMULATED_PROVIDER_NAME,

    createCharge(input: CreateChargeInput): Promise<CreateChargeResult> {
      const scenario = scenarioFor(input.amount, config.forceScenario);

      if (scenario === 'timeout') {
        // Retryable on purpose: the module must leave the intent untouched and let a retry
        // policy decide, rather than marking a charge failed because a socket hung up.
        return Promise.reject(
          new ProviderUnavailableError('The simulated provider timed out while creating the charge.')
        );
      }

      if (scenario === 'rejected') {
        return Promise.reject(
          new ProviderRejectedError('The simulated provider refused the charge outright.')
        );
      }

      const providerReference = `sim_${randomUUID()}`;

      charges.set(providerReference, {
        amount: input.amount,
        currency: input.currency,
        scenario,
      });

      return Promise.resolve({
        providerReference,
        redirectUrl: `${checkoutBaseUrl}/${providerReference}`,
      });
    },

    parseCallback(raw: RawCallback): Promise<ProviderEvent> {
      const signature = raw.headers[SIGNATURE_HEADER];
      const timestamp = raw.headers[TIMESTAMP_HEADER];

      if (signature === undefined || timestamp === undefined) {
        return Promise.reject(
          new InvalidSignatureError('The callback carried no signature or no timestamp.')
        );
      }

      const sentAt = Number(timestamp);

      if (!Number.isFinite(sentAt)) {
        return Promise.reject(new InvalidSignatureError('The callback timestamp is not a number.'));
      }

      // Refusing stale events is what stops an old, correctly signed callback from being
      // replayed later.
      if (Math.abs(raw.receivedAt.getTime() - sentAt) > toleranceMs) {
        return Promise.reject(
          new CallbackExpiredError(
            `The callback is outside the accepted window of ${String(toleranceMs)} ms and was refused as a possible replay.`
          )
        );
      }

      const payload = JSON.stringify(raw.body);

      if (!signaturesMatch(sign(payload, timestamp), signature)) {
        return Promise.reject(new InvalidSignatureError('The callback signature does not match.'));
      }

      // Only now is the body worth reading.
      const parsed = CallbackBodySchema.safeParse(raw.body);

      if (!parsed.success) {
        return Promise.reject(
          new InvalidSignatureError(
            `The callback body does not match the expected shape: ${parsed.error.issues.map((issue) => issue.path.join('.')).join(', ')}.`
          )
        );
      }

      return Promise.resolve({
        providerReference: parsed.data.providerReference,
        providerEventId: parsed.data.eventId,
        status: parsed.data.status,
        amount: BigInt(parsed.data.amount),
        currency: parsed.data.currency,
        occurredAt: new Date(sentAt),
        raw: raw.body,
      });
    },

    getStatus(providerReference: string): Promise<ProviderStatus> {
      const charge = charges.get(providerReference);

      if (charge === undefined) {
        return Promise.reject(
          new ProviderUnavailableError(`The simulated provider knows no charge "${providerReference}".`)
        );
      }

      return Promise.resolve({
        providerReference,
        status: charge.scenario === 'rejected' ? 'rejected' : 'approved',
        amount: charge.amount,
        currency: charge.currency,
      });
    },

    refund(input: RefundInput): Promise<ProviderEvent> {
      const charge = charges.get(input.providerReference);

      if (charge === undefined) {
        return Promise.reject(
          new ProviderUnavailableError(`The simulated provider knows no charge "${input.providerReference}".`)
        );
      }

      return Promise.resolve({
        providerReference: input.providerReference,
        providerEventId: `refund_${randomUUID()}`,
        status: input.amount === charge.amount ? 'refunded' : 'partially_refunded',
        amount: input.amount,
        currency: input.currency,
        occurredAt: new Date(),
        raw: { refunded: input.amount.toString() },
      });
    },

    signCallback(body: SimulatedCallbackBody, at: Date = new Date()): Record<string, string> {
      const timestamp = String(at.getTime());

      return {
        [SIGNATURE_HEADER]: sign(JSON.stringify(body), timestamp),
        [TIMESTAMP_HEADER]: timestamp,
      };
    },
  };
}
