import { describe, expect, it } from 'vitest';

import type { PlanLimits } from '../domain/plan.js';
import { createShopLogoLinker } from '../domain/shop.js';
import { ShopInMemoryRepository } from '../repositories/shops/index.js';

import { PlanUsageService } from './plan-usage.service.js';

/** The in-memory shop is in Buenos Aires, UTC-3 all year. */
const setUp = ({ limits, used, now }: { limits: PlanLimits; used: number; now: string }) => {
  const countedSince: Date[] = [];
  const usage = new PlanUsageService({
    limits: () => Promise.resolve(limits),
    orders: {
      countCreatedSince: (_shopId, since) => {
        countedSince.push(since);
        return Promise.resolve(used);
      },
    },
    shops: new ShopInMemoryRepository(createShopLogoLinker('https://api.test/api')),
    now: () => new Date(now),
  });
  return { usage, countedSince };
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
});
