import { describe, expect, it } from 'vitest';

import {
  CallbackExpiredError,
  InvalidSignatureError,
  PaymentConfigurationError,
  ProviderRejectedError,
  ProviderUnavailableError,
} from '../../errors/payment-error';
import type { CreateChargeInput } from '../../ports/payment-provider';

import {
  createSimulatedProvider,
  SIGNATURE_HEADER,
  SIMULATED_AMOUNTS,
  TIMESTAMP_HEADER,
} from './simulated-provider';
import type { SimulatedCallbackBody } from './simulated-provider';

const SIGNING_SECRET = 'a-secret-long-enough-to-be-one';

function charge(amount: bigint): CreateChargeInput {
  return {
    intentId: 'intent-1',
    externalReference: 'ORDER-0001',
    amount,
    currency: 'PYG',
    metadata: {},
    expiresAt: null,
  };
}

describe('configuration', () => {
  it('refuses to be built without a signing secret', () => {
    // R11: this fails when the module is wired up, not at the first real charge.
    expect(() => createSimulatedProvider({ signingSecret: '  ' })).toThrowError(PaymentConfigurationError);
  });
});

/** §7 requires the simulator to cover all six. Each one gets an assertion here. */
describe('the six scenarios', () => {
  const provider = createSimulatedProvider({ signingSecret: SIGNING_SECRET });

  it('1 — approved: any ordinary amount produces a redirect', async () => {
    const result = await provider.createCharge(charge(150_000n));

    expect(result.providerReference).toMatch(/^sim_/);
    expect(result.redirectUrl).toContain(result.providerReference);
  });

  it('2 — rejected: the reserved amount is refused, and not retryable', async () => {
    await expect(provider.createCharge(charge(SIMULATED_AMOUNTS.rejected))).rejects.toThrowError(
      ProviderRejectedError
    );

    await provider.createCharge(charge(SIMULATED_AMOUNTS.rejected)).catch((error: unknown) => {
      // Retrying a definitive rejection only burns provider quota.
      expect((error as ProviderRejectedError).retryable).toBe(false);
    });
  });

  it('3 — timeout: fails as unavailable, and is retryable', async () => {
    await provider.createCharge(charge(SIMULATED_AMOUNTS.timeout)).catch((error: unknown) => {
      expect(error).toBeInstanceOf(ProviderUnavailableError);
      expect((error as ProviderUnavailableError).retryable).toBe(true);
    });

    expect.assertions(2);
  });

  it('4 — duplicate: the same event id signs identically, so the module can recognise it', async () => {
    const created = await provider.createCharge(charge(SIMULATED_AMOUNTS.duplicate));
    const body: SimulatedCallbackBody = {
      providerReference: created.providerReference,
      eventId: 'evt-same',
      status: 'approved',
      amount: SIMULATED_AMOUNTS.duplicate.toString(),
      currency: 'PYG',
    };
    const at = new Date();

    const first = await provider.parseCallback({ headers: provider.signCallback(body, at), body, receivedAt: at });
    const second = await provider.parseCallback({ headers: provider.signCallback(body, at), body, receivedAt: at });

    // The adapter reports the same fact twice; deduplicating is the module's job, not its own.
    expect(first.providerEventId).toBe(second.providerEventId);
  });

  it('5 — out of order: a pending can be reported after an approval', async () => {
    const created = await provider.createCharge(charge(SIMULATED_AMOUNTS.out_of_order));
    const at = new Date();
    const body: SimulatedCallbackBody = {
      providerReference: created.providerReference,
      eventId: 'evt-late',
      status: 'pending',
      amount: SIMULATED_AMOUNTS.out_of_order.toString(),
      currency: 'PYG',
    };

    const event = await provider.parseCallback({
      headers: provider.signCallback(body, at),
      body,
      receivedAt: at,
    });

    // The adapter normalises it and hands it over; the state machine decides to discard it.
    expect(event.status).toBe('pending');
  });

  it('6 — invalid signature: a forged callback is refused', async () => {
    const body: SimulatedCallbackBody = {
      providerReference: 'sim_whatever',
      eventId: 'evt-forged',
      status: 'approved',
      amount: '150000',
      currency: 'PYG',
    };

    await expect(
      provider.parseCallback({
        headers: { [SIGNATURE_HEADER]: 'deadbeef', [TIMESTAMP_HEADER]: String(Date.now()) },
        body,
        receivedAt: new Date(),
      })
    ).rejects.toThrowError(InvalidSignatureError);
  });
});

describe('signature verification', () => {
  const provider = createSimulatedProvider({ signingSecret: SIGNING_SECRET });

  it('refuses a signature produced with a different secret', async () => {
    const other = createSimulatedProvider({ signingSecret: 'a-different-secret-entirely' });
    const body: SimulatedCallbackBody = {
      providerReference: 'sim_x',
      eventId: 'evt-1',
      status: 'approved',
      amount: '1000',
      currency: 'PYG',
    };
    const at = new Date();

    await expect(
      provider.parseCallback({ headers: other.signCallback(body, at), body, receivedAt: at })
    ).rejects.toThrowError(InvalidSignatureError);
  });

  it('refuses a body altered after signing', async () => {
    const body: SimulatedCallbackBody = {
      providerReference: 'sim_x',
      eventId: 'evt-1',
      status: 'approved',
      amount: '1000',
      currency: 'PYG',
    };
    const at = new Date();
    const headers = provider.signCallback(body, at);

    await expect(
      provider.parseCallback({ headers, body: { ...body, amount: '999999' }, receivedAt: at })
    ).rejects.toThrowError(InvalidSignatureError);
  });

  it('refuses an event older than the tolerance window', async () => {
    const body: SimulatedCallbackBody = {
      providerReference: 'sim_x',
      eventId: 'evt-1',
      status: 'approved',
      amount: '1000',
      currency: 'PYG',
    };
    const signedLongAgo = new Date(Date.now() - 60 * 60 * 1000);

    await expect(
      provider.parseCallback({
        headers: provider.signCallback(body, signedLongAgo),
        body,
        receivedAt: new Date(),
      })
    ).rejects.toThrowError(CallbackExpiredError);
  });

  it('refuses a payload whose shape is wrong, even when correctly signed', async () => {
    const at = new Date();
    // Signed by us, so the signature is valid — the shape is what fails.
    const body = { providerReference: 'sim_x', eventId: 'evt-1', status: 'levitating' };

    await expect(
      provider.parseCallback({
        headers: provider.signCallback(body as SimulatedCallbackBody, at),
        body,
        receivedAt: at,
      })
    ).rejects.toThrowError(InvalidSignatureError);
  });
});

describe('forceScenario', () => {
  it('selects a scenario without the amount having to be a reserved value', async () => {
    const provider = createSimulatedProvider({
      signingSecret: SIGNING_SECRET,
      forceScenario: 'timeout',
    });

    await expect(provider.createCharge(charge(150_000n))).rejects.toThrowError(ProviderUnavailableError);
  });
});
