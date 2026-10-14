import { beforeEach, describe, expect, it } from 'vitest';

import { UnsupportedOperationError } from '../../errors/payment-error';
import { createNoopAnalytics } from '../../ports/analytics-port';
import { createInMemoryPaymentRepository } from '../../repository/in-memory-payment-repository';
import type { PaymentRepository } from '../../repository/payment-repository';
import { createPaymentService } from '../../service/payment-service';
import type { PaymentService } from '../../service/payment-service';

import { createManualProvider } from './manual-provider';


describe('manual provider', () => {
  let repository: PaymentRepository;
  let service: PaymentService;

  beforeEach(() => {
    repository = createInMemoryPaymentRepository();
    service = createPaymentService({
      repository,
      provider: createManualProvider(),
      analytics: createNoopAnalytics(),
    });
  });

  async function createIntent(key = 'manual-1'): Promise<string> {
    const result = await service.createIntent({
      externalReference: 'REF-0001',
      amount: 250_000n,
      currency: 'PYG',
      idempotencyKey: key,
    });

    return result.intent.id;
  }

  it('registers the charge and leaves it pending, with nowhere to redirect', async () => {
    const result = await service.createIntent({
      externalReference: 'REF-0001',
      amount: 250_000n,
      currency: 'PYG',
      idempotencyKey: 'manual-created',
    });

    expect(result.intent.status).toBe('pending');
    expect(result.redirectUrl).toBeNull();
  });

  it('accepts no callbacks, so there is no unsigned path into approval', async () => {
    const provider = createManualProvider();

    await expect(
      provider.parseCallback({ headers: {}, body: {}, receivedAt: new Date() })
    ).rejects.toThrowError(UnsupportedOperationError);
  });

  it('does not implement refunds, and says so rather than pretending', () => {
    // The port marks refund optional precisely so an adapter can decline it honestly.
    expect('refund' in createManualProvider()).toBe(false);
  });

  it('lets an operator approve it, and records who did', async () => {
    const id = await createIntent('manual-approve');

    const result = await service.settleManually(id, 'approved', 'alberto');

    expect(result.intent.status).toBe('approved');

    const events = await repository.listEvents(id);
    const settlement = events.at(-1);

    expect(settlement?.source).toBe('manual');
    // A manual approval with no record of who approved it is worse than no record at all.
    expect(settlement?.rawPayload).toEqual({ settledBy: 'alberto' });
  });

  it('lets an operator reject it', async () => {
    const id = await createIntent('manual-reject');

    const result = await service.settleManually(id, 'rejected', 'alberto');

    expect(result.intent.status).toBe('rejected');
  });

  it('routes manual settlements through the same state machine', async () => {
    const id = await createIntent('manual-twice');

    await service.settleManually(id, 'approved', 'alberto');

    // Already settled: a second attempt is a straggler, and the terminal state stands.
    const second = await service.settleManually(id, 'rejected', 'alberto');

    expect(second.outcome).toBe('out_of_order');
    expect(second.intent.status).toBe('approved');
  });
});
