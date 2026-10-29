import { describe, expect, it } from 'vitest';

import type { AiCallCounts } from '../domain/ai-credits.js';
import type { PlanLimits } from '../domain/plan.js';
import { createShopLogoLinker } from '../domain/shop.js';
import { ShopInMemoryRepository } from '../repositories/shops/index.js';

import { PlanUsageService } from './plan-usage.service.js';

/** The in-memory shop is in Buenos Aires, UTC-3 all year. */
const setUp = ({
  limits,
  used,
  now,
  calls = { reception: 0, diagnosis: 0, chat: 0 },
  packs = [],
}: {
  limits: PlanLimits;
  used?: number;
  now: string;
  calls?: AiCallCounts;
  packs?: number[];
}) => {
  const countedSince: Date[] = [];
  const creditPeriods: [Date, Date][] = [];
  const usage = new PlanUsageService({
    limits: () => Promise.resolve(limits),
    orders: {
      countCreatedSince: (_shopId, since) => {
        countedSince.push(since);
        return Promise.resolve(used ?? 0);
      },
    },
    credits: {
      countCalls: (_shopId, from, to) => {
        creditPeriods.push([from, to]);
        return Promise.resolve(calls);
      },
      listPacks: (shopId, month) =>
        Promise.resolve(
          packs.map((credits, index) => ({
            id: `pack-${String(index)}`,
            shopId,
            month,
            credits,
            note: null,
            createdAt: new Date(now),
          }))
        ),
    },
    shops: new ShopInMemoryRepository(createShopLogoLinker('https://api.test/api')),
    now: () => new Date(now),
  });
  return { usage, countedSince, creditPeriods };
};

describe('PlanUsageService', () => {
  it("counts the month from midnight of the first in the shop's timezone", async () => {
    // 02:00 UTC on November 1st is still October 31st in the shop.
    const { usage, countedSince } = setUp({
      limits: { orders: 100 },
      used: 12,
      now: '2026-11-01T02:00:00Z',
    });

    expect(await usage.orders('shop-1')).toEqual({ used: 12, limit: 100, resetsOn: '2026-11-01' });
    expect(countedSince).toEqual([new Date('2026-10-01T03:00:00Z')]);
  });

  it('caps nothing when the plan has no order quota', async () => {
    const { usage } = setUp({ limits: {}, used: 5000, now: '2026-10-15T12:00:00Z' });

    expect((await usage.orders('shop-1')).limit).toBeNull();
    await expect(usage.assertCanOpenOrder('shop-1')).resolves.toBeUndefined();
  });

  it('lets the last order of the month in and refuses the next one', async () => {
    const below = setUp({ limits: { orders: 100 }, used: 99, now: '2026-10-15T12:00:00Z' });
    const reached = setUp({ limits: { orders: 100 }, used: 100, now: '2026-10-15T12:00:00Z' });

    await expect(below.usage.assertCanOpenOrder('shop-1')).resolves.toBeUndefined();
    await expect(reached.usage.assertCanOpenOrder('shop-1')).rejects.toMatchObject({
      code: 'PLAN_ORDER_LIMIT',
      details: { limit: 100, resetsOn: '2026-11-01' },
    });
  });

  it("counts a month's AI credits by what each call costs, on top of the month's packs", async () => {
    const { usage, creditPeriods } = setUp({
      limits: { aiCredits: 150 },
      now: '2026-11-01T02:00:00Z',
      calls: { reception: 10, diagnosis: 4, chat: 6 },
      packs: [50],
    });

    expect(await usage.aiCredits('shop-1')).toEqual({
      used: 40,
      limit: 200,
      resetsOn: '2026-11-01',
      included: 150,
      packs: 50,
      calls: { reception: 10, diagnosis: 4, chat: 6 },
    });
    expect(creditPeriods).toEqual([
      [new Date('2026-10-01T03:00:00Z'), new Date('2026-11-01T03:00:00Z')],
    ]);
  });

  it('refuses a call whose cost no longer fits, and lets a cheaper one in', async () => {
    const { usage } = setUp({
      limits: { aiCredits: 150 },
      now: '2026-10-15T12:00:00Z',
      calls: { reception: 49, diagnosis: 1, chat: 0 },
    });

    await expect(usage.assertCanSpendAiCredits('shop-1', 'reception')).rejects.toMatchObject({
      code: 'PLAN_AI_CREDITS_LIMIT',
      details: { limit: 150, used: 148, resetsOn: '2026-11-01' },
    });
    await expect(usage.assertCanSpendAiCredits('shop-1', 'diagnosis')).resolves.toBeUndefined();
  });

  it('never refuses the assistant on a plan with no AI credit quota', async () => {
    const { usage } = setUp({
      limits: {},
      now: '2026-10-15T12:00:00Z',
      calls: { reception: 5000, diagnosis: 0, chat: 0 },
    });

    expect((await usage.aiCredits('shop-1')).limit).toBeNull();
    await expect(usage.assertCanSpendAiCredits('shop-1', 'reception')).resolves.toBeUndefined();
  });
});
