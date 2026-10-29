import type { AiCallCounts, AiCreditPack, NewAiCreditPack } from '../../domain/ai-credits.js';
import { totalsByModel, type ModelTotals } from '../../domain/assistant-usage.js';
import type { AssistantRunInMemoryRepository } from '../assistant-runs/index.js';
import type { DictationRunInMemoryRepository } from '../dictation-runs/index.js';
import type { IntakeDraftInMemoryRepository } from '../intake-drafts/index.js';

import type { AiCreditRepository, CreditShop } from './ai-credit.repository.js';

interface CallSources {
  drafts: Pick<IntakeDraftInMemoryRepository, 'drafts'>;
  dictationRuns: Pick<DictationRunInMemoryRepository, 'runs'>;
  assistantRuns: Pick<AssistantRunInMemoryRepository, 'runs'>;
}

/**
 * In-memory implementation for tests: it reads the calls the other in-memory repositories
 * kept, and every shop with a call or a pack is its own tenant, as in ShopInMemoryRepository.
 */
export class AiCreditInMemoryRepository implements AiCreditRepository {
  readonly packs: AiCreditPack[] = [];

  constructor(private readonly sources: CallSources) {}

  private calls(shopId: string, from: Date, to: Date) {
    const within = <T extends { shopId: string; createdAt: Date }>(rows: readonly T[]) =>
      rows.filter((row) => row.shopId === shopId && row.createdAt >= from && row.createdAt < to);
    return {
      drafts: within(this.sources.drafts.drafts),
      dictations: within(this.sources.dictationRuns.runs),
      assistant: within(this.sources.assistantRuns.runs),
    };
  }

  countCalls(shopId: string, from: Date, to: Date): Promise<AiCallCounts> {
    const { drafts, dictations, assistant } = this.calls(shopId, from, to);
    return Promise.resolve({
      reception: drafts.length,
      diagnosis: dictations.length,
      chat: assistant.filter((run) => run.task === 'chat').length,
    });
  }

  modelTotals(shopId: string, from: Date, to: Date): Promise<ModelTotals[]> {
    const { drafts, dictations, assistant } = this.calls(shopId, from, to);
    return Promise.resolve(totalsByModel([...drafts, ...dictations, ...assistant]));
  }

  addPack(shopId: string, input: NewAiCreditPack): Promise<AiCreditPack> {
    const pack = {
      ...input,
      id: `ai-credit-pack-${String(this.packs.length + 1)}`,
      shopId,
      createdAt: new Date(),
    };
    this.packs.push(pack);
    return Promise.resolve(pack);
  }

  listPacks(shopId: string, month: string): Promise<AiCreditPack[]> {
    return Promise.resolve(
      this.packs.filter((pack) => pack.shopId === shopId && pack.month === month)
    );
  }

  listShops(): Promise<CreditShop[]> {
    const ids = new Set([
      ...this.sources.drafts.drafts.map((draft) => draft.shopId),
      ...this.sources.dictationRuns.runs.map((run) => run.shopId),
      ...this.sources.assistantRuns.runs.map((run) => run.shopId),
      ...this.packs.map((pack) => pack.shopId),
    ]);
    return Promise.resolve([...ids].sort().map(toShop));
  }

  findShopByTenant(tenantId: string): Promise<CreditShop | null> {
    return Promise.resolve(toShop(tenantId));
  }
}

function toShop(id: string): CreditShop {
  return { id, name: `Taller ${id}`, tenantId: id, timezone: 'America/Argentina/Buenos_Aires' };
}
