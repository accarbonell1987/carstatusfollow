import {
  MAX_AI_CREDIT_PACK,
  monthKeyOf,
  toAiCreditAllowance,
  type AiCreditAllowance,
  type AiCreditPack,
  type ShopAiUsage,
} from '../domain/ai-credits.js';
import { startOfDayIn } from '../domain/appointment.js';
import { addMonths, calendarDateIn } from '../domain/maintenance.js';
import type { PlanLimits } from '../domain/plan.js';
import { NotFoundError, ValidationError } from '../errors.js';
import type { AiCreditRepository, CreditShop } from '../repositories/ai-credits/index.js';

interface AiCreditReportDependencies {
  credits: AiCreditRepository;
  /** The caps of the tenant's plan, as `createPlanLimitsReader` reads them. */
  limits: (tenantId: string) => Promise<PlanLimits>;
  now?: (() => Date) | undefined;
}

const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * What Corehub's backoffice reads and does about the assistant's credits: every shop's month
 * (the Enterprise invoice is the credits it used past the 2.000 its price includes), and the
 * packs it sells on top of a plan. A past month is told against today's plan.
 */
export class AiCreditReportService {
  constructor(private readonly dependencies: AiCreditReportDependencies) {}

  async report(month: string): Promise<{ month: string; shops: ShopAiUsage[] }> {
    if (!MONTH_KEY.test(month)) {
      throw new ValidationError('The month is YYYY-MM');
    }
    const shops = await this.dependencies.credits.listShops();
    return { month, shops: await Promise.all(shops.map((shop) => this.shopMonth(shop, month))) };
  }

  /** Adds a pack to the tenant's shop for its current month, and answers its new allowance. */
  async addPack(
    tenantId: string,
    { credits, note }: { credits: number; note: string | null }
  ): Promise<{ pack: AiCreditPack; credits: AiCreditAllowance }> {
    if (!Number.isInteger(credits) || credits < 1 || credits > MAX_AI_CREDIT_PACK) {
      throw new ValidationError(`A pack adds from 1 to ${String(MAX_AI_CREDIT_PACK)} credits`);
    }
    const shop = await this.dependencies.credits.findShopByTenant(tenantId);
    if (!shop) {
      throw new NotFoundError('Shop', tenantId);
    }
    const today = calendarDateIn(this.dependencies.now?.() ?? new Date(), shop.timezone);
    const pack = await this.dependencies.credits.addPack(shop.id, {
      month: monthKeyOf(today),
      credits,
      note,
    });
    const { credits: allowance } = await this.shopMonth(shop, pack.month);
    return { pack, credits: allowance };
  }

  private async shopMonth(shop: CreditShop, month: string): Promise<ShopAiUsage> {
    const { credits, limits } = this.dependencies;
    const start = `${month}-01`;
    const next = addMonths(start, 1);
    const from = startOfDayIn(start, shop.timezone);
    const to = startOfDayIn(next, shop.timezone);
    const [calls, packs, models, planLimits] = await Promise.all([
      credits.countCalls(shop.id, from, to),
      credits.listPacks(shop.id, month),
      credits.modelTotals(shop.id, from, to),
      shop.tenantId ? limits(shop.tenantId) : Promise.resolve<PlanLimits>({}),
    ]);
    return {
      tenantId: shop.tenantId,
      shopName: shop.name,
      credits: toAiCreditAllowance({
        included: planLimits.aiCredits ?? null,
        packs: packs.reduce((total, pack) => total + pack.credits, 0),
        calls,
        resetsOn: next,
      }),
      models,
    };
  }
}
