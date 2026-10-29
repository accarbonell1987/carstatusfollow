import type { AiCallCounts, AiCreditPack, NewAiCreditPack } from '../../domain/ai-credits.js';
import type { ModelTotals } from '../../domain/assistant-usage.js';

/** A shop as Corehub's AI report lists it. */
export interface CreditShop {
  id: string;
  name: string;
  tenantId: string | null;
  timezone: string;
}

/**
 * The shop's AI credits: the calls that spend them, read from the tables that already keep
 * each call (reception drafts, dictation runs, the chat's assistant runs), and the packs
 * bought on top of the plan. Every period is [from, to).
 */
export interface AiCreditRepository {
  countCalls(shopId: string, from: Date, to: Date): Promise<AiCallCounts>;
  /** What every AI call of the shop cost in the period, free ones included, per model. */
  modelTotals(shopId: string, from: Date, to: Date): Promise<ModelTotals[]>;
  addPack(shopId: string, input: NewAiCreditPack): Promise<AiCreditPack>;
  listPacks(shopId: string, month: string): Promise<AiCreditPack[]>;
  listShops(): Promise<CreditShop[]>;
  findShopByTenant(tenantId: string): Promise<CreditShop | null>;
}
