import { describe, expect, it, vi } from 'vitest';

import type { PlanModule } from '../domain/plan.js';

import { ShopPlanService } from './shop-plan.service.js';

describe('ShopPlanService', () => {
  const getModules = vi
    .fn<(tenantId: string) => Promise<PlanModule[]>>()
    .mockResolvedValue(['workshop', 'portal']);

  it("answers from the plan of the shop's tenant", async () => {
    const service = new ShopPlanService(
      { findTenantId: () => Promise.resolve('tenant-1') },
      getModules
    );

    expect(await service.hasModule('shop-1', 'portal')).toBe(true);
    expect(await service.hasModule('shop-1', 'repairs')).toBe(false);
    expect(getModules).toHaveBeenCalledWith('tenant-1');
  });

  it('gives nothing to a shop without a tenant', async () => {
    const service = new ShopPlanService({ findTenantId: () => Promise.resolve(null) }, getModules);

    expect(await service.hasModule('shop-1', 'workshop')).toBe(false);
  });
});
