import type { PlanModule } from '../domain/plan.js';
import type { ShopRepository } from '../repositories/shops/index.js';

/**
 * What a shop's plan includes, for the requests that come without a staff token: the
 * customer portal and the emails it sends. Staff requests read it from the token instead.
 */
export class ShopPlanService {
  constructor(
    private readonly shops: Pick<ShopRepository, 'findTenantId'>,
    private readonly getModules: (tenantId: string) => Promise<PlanModule[]>
  ) {}

  /** A shop no tenant has signed in to yet has no plan, so nothing. */
  async hasModule(shopId: string, module: PlanModule): Promise<boolean> {
    const tenantId = await this.shops.findTenantId(shopId);
    return tenantId !== null && (await this.getModules(tenantId)).includes(module);
  }
}
