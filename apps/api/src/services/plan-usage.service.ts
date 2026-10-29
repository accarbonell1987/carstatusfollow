import {
  AI_CREDIT_COSTS,
  monthKeyOf,
  toAiCreditAllowance,
  type AiCreditAllowance,
  type CreditedTask,
} from '../domain/ai-credits.js';
import { startOfDayIn } from '../domain/appointment.js';
import { calendarDateIn } from '../domain/maintenance.js';
import { monthOf, type PlanAllowance, type PlanLimits } from '../domain/plan.js';
import { NotFoundError, PlanAiCreditsLimitError, PlanOrderLimitError } from '../errors.js';
import type { AiCreditRepository } from '../repositories/ai-credits/index.js';
import type { ServiceOrderRepository } from '../repositories/service-orders/index.js';
import type { ShopRepository } from '../repositories/shops/index.js';

interface PlanUsageDependencies {
  /** The caps of the shop's plan; empty when it caps nothing or the IAM could not say. */
  limits: (shopId: string) => Promise<PlanLimits>;
  orders: Pick<ServiceOrderRepository, 'countCreatedSince'>;
  credits: Pick<AiCreditRepository, 'countCalls' | 'listPacks'>;
  shops: Pick<ShopRepository, 'findProfile'>;
  now?: (() => Date) | undefined;
}

/** A calendar month of the shop: its first instant, the next month's, and its key. */
interface ShopMonth {
  from: Date;
  to: Date;
  key: string;
  resetsOn: string;
}

/**
 * How much of its monthly caps a shop has used. Months follow the shop's timezone, so the
 * count starts over at midnight of the first where the shop is.
 */
export class PlanUsageService {
  constructor(private readonly dependencies: PlanUsageDependencies) {}

  async orders(shopId: string): Promise<PlanAllowance> {
    const month = await this.month(shopId);
    const [limits, used] = await Promise.all([
      this.dependencies.limits(shopId),
      this.dependencies.orders.countCreatedSince(shopId, month.from),
    ]);
    return { used, limit: limits.orders ?? null, resetsOn: month.resetsOn };
  }

  /** Throws when the month's orders already reached the plan's cap. */
  async assertCanOpenOrder(shopId: string): Promise<void> {
    const allowance = await this.orders(shopId);
    if (allowance.limit !== null && allowance.used >= allowance.limit) {
      throw new PlanOrderLimitError(allowance.limit, allowance.resetsOn);
    }
  }

  async aiCredits(shopId: string): Promise<AiCreditAllowance> {
    const month = await this.month(shopId);
    const { limits, credits } = this.dependencies;
    const [planLimits, calls, packs] = await Promise.all([
      limits(shopId),
      credits.countCalls(shopId, month.from, month.to),
      credits.listPacks(shopId, month.key),
    ]);
    return toAiCreditAllowance({
      included: planLimits.aiCredits ?? null,
      packs: packs.reduce((total, pack) => total + pack.credits, 0),
      calls,
      resetsOn: month.resetsOn,
    });
  }

  /** Throws when what the task costs no longer fits in the month's credits. */
  async assertCanSpendAiCredits(shopId: string, task: CreditedTask): Promise<void> {
    const allowance = await this.aiCredits(shopId);
    if (allowance.limit !== null && allowance.used + AI_CREDIT_COSTS[task] > allowance.limit) {
      throw new PlanAiCreditsLimitError(allowance.limit, allowance.used, allowance.resetsOn);
    }
  }

  private async month(shopId: string): Promise<ShopMonth> {
    const shop = await this.dependencies.shops.findProfile(shopId);
    if (!shop) {
      throw new NotFoundError('Shop', shopId);
    }
    const now = this.dependencies.now?.() ?? new Date();
    const month = monthOf(calendarDateIn(now, shop.timezone));
    return {
      from: startOfDayIn(month.start, shop.timezone),
      to: startOfDayIn(month.next, shop.timezone),
      key: monthKeyOf(month.start),
      resetsOn: month.next,
    };
  }
}
