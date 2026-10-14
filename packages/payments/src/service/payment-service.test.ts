import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createSimulatedProvider,
  SIGNATURE_HEADER,
  SIMULATED_AMOUNTS,
  TIMESTAMP_HEADER,
} from '../adapters/simulated/simulated-provider';
import type { SimulatedCallbackBody, SimulatedProvider } from '../adapters/simulated/simulated-provider';
import {
  CallbackExpiredError,
  InvalidSignatureError,
  ProviderUnavailableError,
} from '../errors/payment-error';
import { createNoopAnalytics } from '../ports/analytics-port';
import type { PaymentProvider, RawCallback } from '../ports/payment-provider';
import { createInMemoryPaymentRepository } from '../repository/in-memory-payment-repository';
import type { PaymentRepository } from '../repository/payment-repository';

import { createPaymentService } from './payment-service';
import type { PaymentService } from './payment-service';

const SIGNING_SECRET = 'a-secret-long-enough-to-be-one';
const PRICE = 150_000n;

/** Wraps a provider so tests can assert how many times it was actually called. */
function countCalls(provider: SimulatedProvider): {
  provider: PaymentProvider;
  createCharge: ReturnType<typeof vi.fn>;
  getStatus: ReturnType<typeof vi.fn>;
} {
  const createCharge = vi.fn(provider.createCharge.bind(provider));
  const getStatus = vi.fn(provider.getStatus.bind(provider));

  return {
    provider: {
      name: provider.name,
      createCharge,
      getStatus,
      parseCallback: provider.parseCallback.bind(provider),
    },
    createCharge,
    getStatus,
  };
}

describe('payment service', () => {
  let repository: PaymentRepository;
  let simulated: SimulatedProvider;
  let spies: ReturnType<typeof countCalls>;
  let service: PaymentService;

  /**
   * Builds a correctly signed callback.
   *
   * Signing time and arrival time are separate arguments on purpose: a replay is precisely an
   * event signed long ago and delivered now, so a helper that conflates the two cannot express
   * the case it is meant to test.
   */
  function signedCallback(
    body: SimulatedCallbackBody,
    signedAt: Date = new Date(),
    receivedAt: Date = signedAt
  ): RawCallback {
    return { headers: simulated.signCallback(body, signedAt), body, receivedAt };
  }

  beforeEach(() => {
    repository = createInMemoryPaymentRepository();
    simulated = createSimulatedProvider({ signingSecret: SIGNING_SECRET });
    spies = countCalls(simulated);
    service = createPaymentService({
      repository,
      provider: spies.provider,
      analytics: createNoopAnalytics(),
    });
  });

  async function createPending(amount = PRICE, key = 'order-1'): ReturnType<PaymentService['createIntent']> {
    return service.createIntent({
      externalReference: 'ORDER-0001',
      amount,
      currency: 'PYG',
      idempotencyKey: key,
    });
  }

  describe('creation', () => {
    it('registers the intent, gets a redirect and lands in pending', async () => {
      const result = await createPending();

      expect(result.reused).toBe(false);
      expect(result.intent.status).toBe('pending');
      expect(result.intent.providerReference).toMatch(/^sim_/);
      expect(result.redirectUrl).toContain(result.intent.providerReference ?? '');
    });

    it('keeps the external reference opaque and gives it back untouched', async () => {
      const result = await createPending();

      expect(result.intent.externalReference).toBe('ORDER-0001');
    });

    it('repeating the idempotency key returns the same intent and never calls the provider again', async () => {
      const first = await createPending(PRICE, 'same-key');
      const second = await createPending(PRICE, 'same-key');

      expect(second.reused).toBe(true);
      expect(second.intent.id).toBe(first.intent.id);
      // The whole point of the key: one charge, not two.
      expect(spies.createCharge).toHaveBeenCalledTimes(1);
      await expect(repository.findIntentByIdempotencyKey('same-key')).resolves.toBeTruthy();
    });

    it('creates exactly one intent when the same key races with itself', async () => {
      // Both callers pass any check-then-insert; only the unique index separates them.
      const results = await Promise.allSettled([
        createPending(PRICE, 'racing'),
        createPending(PRICE, 'racing'),
      ]);

      const fulfilled = results.filter((result) => result.status === 'fulfilled');

      expect(fulfilled).toHaveLength(2);
      expect(spies.createCharge).toHaveBeenCalledTimes(1);
    });

    it('leaves the intent untouched when the provider times out', async () => {
      // A retryable failure must not mark the charge as anything: it simply has not happened.
      await expect(createPending(SIMULATED_AMOUNTS.timeout, 'timeout-key')).rejects.toThrowError(
        ProviderUnavailableError
      );

      const stored = await repository.findIntentByIdempotencyKey('timeout-key');

      expect(stored?.status).toBe('created');
      expect(stored?.providerReference).toBeNull();
    });

    it('marks the timeout error as retryable so a retry policy can act on it', async () => {
      await createPending(SIMULATED_AMOUNTS.timeout, 'timeout-flag').catch((error: unknown) => {
        expect(error).toBeInstanceOf(ProviderUnavailableError);
        expect((error as ProviderUnavailableError).retryable).toBe(true);
      });

      expect.assertions(2);
    });
  });

  describe('callbacks', () => {
    it('approves on a signed callback whose amount matches', async () => {
      const { intent } = await createPending();

      const result = await service.handleCallback(
        signedCallback({
          providerReference: intent.providerReference ?? '',
          eventId: 'evt-1',
          status: 'approved',
          amount: PRICE.toString(),
          currency: 'PYG',
        })
      );

      expect(result.changed).toBe(true);
      expect(result.outcome).toBe('transition');
      expect(result.intent.status).toBe('approved');
    });

    it('confirms the amount against the provider before approving', async () => {
      const { intent } = await createPending();

      await service.handleCallback(
        signedCallback({
          providerReference: intent.providerReference ?? '',
          eventId: 'evt-confirm',
          status: 'approved',
          amount: PRICE.toString(),
          currency: 'PYG',
        })
      );

      // The signature proves the origin; only the query proves the amount.
      expect(spies.getStatus).toHaveBeenCalledTimes(1);
    });

    it('does not approve when the callback amount differs from the intent', async () => {
      const { intent } = await createPending();

      const result = await service.handleCallback(
        signedCallback({
          providerReference: intent.providerReference ?? '',
          eventId: 'evt-tampered',
          status: 'approved',
          amount: '1',
          currency: 'PYG',
        })
      );

      expect(result.outcome).toBe('amount_mismatch');
      expect(result.changed).toBe(false);
      expect(result.intent.status).toBe('pending');

      const events = await repository.listEvents(intent.id);

      // Refused, and recorded — a real discrepancy needs to be visible afterwards.
      expect(events.some((event) => event.kind === 'amount_mismatch')).toBe(true);
    });

    it('does not approve when the currency differs', async () => {
      const { intent } = await createPending();

      const result = await service.handleCallback(
        signedCallback({
          providerReference: intent.providerReference ?? '',
          eventId: 'evt-currency',
          status: 'approved',
          amount: PRICE.toString(),
          currency: 'USD',
        })
      );

      expect(result.outcome).toBe('amount_mismatch');
      expect(result.intent.status).toBe('pending');
    });

    it('has no effect the second time the same callback arrives', async () => {
      const { intent } = await createPending();
      const callback = signedCallback({
        providerReference: intent.providerReference ?? '',
        eventId: 'evt-duplicate',
        status: 'approved',
        amount: PRICE.toString(),
        currency: 'PYG',
      });

      const first = await service.handleCallback(callback);
      const second = await service.handleCallback(callback);

      expect(first.changed).toBe(true);
      expect(second.changed).toBe(false);
      expect(second.outcome).toBe('redelivery');
      expect(second.intent.status).toBe('approved');

      const transitions = (await repository.listEvents(intent.id)).filter(
        (event) => event.kind === 'transition' && event.toStatus === 'approved'
      );

      // One approval, not two — no double effect.
      expect(transitions).toHaveLength(1);
    });

    it('ignores a pending that arrives after an approval, and records it', async () => {
      const { intent } = await createPending();
      const reference = intent.providerReference ?? '';

      await service.handleCallback(
        signedCallback({
          providerReference: reference,
          eventId: 'evt-approve',
          status: 'approved',
          amount: PRICE.toString(),
          currency: 'PYG',
        })
      );

      const late = await service.handleCallback(
        signedCallback({
          providerReference: reference,
          eventId: 'evt-late-pending',
          status: 'pending',
          amount: PRICE.toString(),
          currency: 'PYG',
        })
      );

      expect(late.outcome).toBe('out_of_order');
      expect(late.changed).toBe(false);
      // The terminal state does not walk backwards.
      expect(late.intent.status).toBe('approved');

      const events = await repository.listEvents(intent.id);

      expect(events.some((event) => event.kind === 'out_of_order')).toBe(true);
    });

    it('rejects a callback whose signature does not match, without touching the intent', async () => {
      const { intent } = await createPending();
      const body: SimulatedCallbackBody = {
        providerReference: intent.providerReference ?? '',
        eventId: 'evt-forged',
        status: 'approved',
        amount: PRICE.toString(),
        currency: 'PYG',
      };

      await expect(
        service.handleCallback({
          headers: { [SIGNATURE_HEADER]: 'deadbeef', [TIMESTAMP_HEADER]: String(Date.now()) },
          body,
          receivedAt: new Date(),
        })
      ).rejects.toThrowError(InvalidSignatureError);

      const stored = await repository.findIntentById(intent.id);

      expect(stored?.status).toBe('pending');
    });

    it('rejects a callback with no signature at all', async () => {
      const { intent } = await createPending();

      await expect(
        service.handleCallback({
          headers: {},
          body: { providerReference: intent.providerReference ?? '' },
          receivedAt: new Date(),
        })
      ).rejects.toThrowError(InvalidSignatureError);
    });

    it('refuses a correctly signed event that is too old to be current', async () => {
      const { intent } = await createPending();
      const longAgo = new Date(Date.now() - 60 * 60 * 1000);

      // Replaying an old, genuinely signed callback is exactly what the window stops.
      await expect(
        service.handleCallback(
          signedCallback(
            {
              providerReference: intent.providerReference ?? '',
              eventId: 'evt-replayed',
              status: 'approved',
              amount: PRICE.toString(),
              currency: 'PYG',
            },
            longAgo,
            new Date()
          )
        )
      ).rejects.toThrowError(CallbackExpiredError);

      const stored = await repository.findIntentById(intent.id);

      expect(stored?.status).toBe('pending');
    });
  });

  describe('the append-only log', () => {
    it('stores the payload with credentials censored', async () => {
      const { intent } = await createPending();
      const body: SimulatedCallbackBody = {
        providerReference: intent.providerReference ?? '',
        eventId: 'evt-secret',
        status: 'approved',
        amount: PRICE.toString(),
        currency: 'PYG',
      };

      // A gateway that echoes back what it was sent is ordinary. The module must not put that
      // in a row it writes.
      const echoed = { ...body, signature: 'deadbeefdeadbeef', apiKey: 'live-key' };
      const at = new Date();

      await service.handleCallback({
        // Signed over what is actually sent: the extra fields are part of the payload the
        // gateway signed, which is exactly the case being tested.
        headers: simulated.signCallback(echoed, at),
        body: echoed,
        receivedAt: at,
      });

      const stored = (await repository.listEvents(intent.id)).at(-1)?.rawPayload as Record<
        string,
        unknown
      >;

      expect(stored['providerReference']).toBe(intent.providerReference);
      expect(stored['signature']).toBe('[redacted]');
      expect(stored['apiKey']).toBe('[redacted]');
      expect(JSON.stringify(stored)).not.toContain('deadbeefdeadbeef');
      expect(JSON.stringify(stored)).not.toContain('live-key');
    });

    it('records every transition with where it came from', async () => {
      const { intent } = await createPending();

      await service.handleCallback(
        signedCallback({
          providerReference: intent.providerReference ?? '',
          eventId: 'evt-log',
          status: 'approved',
          amount: PRICE.toString(),
          currency: 'PYG',
        })
      );

      const events = await repository.listEvents(intent.id);

      expect(events.map((event) => [event.fromStatus, event.toStatus, event.source])).toEqual([
        ['created', 'pending', 'api'],
        ['pending', 'approved', 'callback'],
      ]);
    });

    it('keeps the provider payload so a strange intent can be reconstructed', async () => {
      const { intent } = await createPending();
      const body: SimulatedCallbackBody = {
        providerReference: intent.providerReference ?? '',
        eventId: 'evt-raw',
        status: 'approved',
        amount: PRICE.toString(),
        currency: 'PYG',
      };

      await service.handleCallback(signedCallback(body));

      const events = await repository.listEvents(intent.id);

      expect(events.at(-1)?.rawPayload).toEqual(body);
    });
  });
});
