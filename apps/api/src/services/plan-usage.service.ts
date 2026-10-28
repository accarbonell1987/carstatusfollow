import { startOfDayIn } from '../domain/appointment.js';
import { calendarDateIn } from '../domain/maintenance.js';
import { monthOf, type PlanAllowance, type PlanLimits } from '../domain/plan.js';
import { NotFoundError, PlanOrderLimitError } from '../errors.js';
import type { ServiceOrderRepository } from '../repositories/service-orders/index.js';
import type { ShopRepository } from '../repositories/shops/index.js';

interface PlanUsageDependencies {
  /** The caps of the shop's plan; empty when it caps nothing or the IAM could not say. */
  limits: (shopId: string) => Promise<PlanLimits>;
  orders: Pick<ServiceOrderRepository, 'countCreatedSince'>;
  shops: Pick<ShopRepository, 'findProfile'>;
  now?: (() => Date) | undefined;
}

/**
 * How much of its monthly caps a shop has used. Months follow the shop's timezone, so the
 * count starts over at midnight of the first where the shop is.
 */
export class PlanUsageService {
  constructor(private readonly dependencies: PlanUsageDependencies) {}

  async orders(shopId: string): Promise<PlanAllowance> {
    const shop = await this.dependencies.shops.findProfile(shopId);
    if (!shop) {
      throw new NotFoundError('Shop', shopId);
    }
    const now = this.dependencies.now?.() ?? new Date();
    const month = monthOf(calendarDateIn(now, shop.timezone));
    const [limits, used] = await Promise.all([
      this.dependencies.limits(shopId),
      this.dependencies.orders.countCreatedSince(shopId, startOfDayIn(month.start, shop.timezone)),
    ]);
    return { used, limit: limits.orders ?? null, resetsOn: month.next };
  }

  /** Throws when the month's orders already reached the plan's cap. */
  async assertCanOpenOrder(shopId: string): Promise<void> {
    const allowance = await this.orders(shopId);
    if (allowance.limit !== null && allowance.used >= allowance.limit) {
      throw new PlanOrderLimitError(allowance.limit, allowance.resetsOn);
    }
  }
}
