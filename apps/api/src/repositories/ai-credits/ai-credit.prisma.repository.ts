import type { AiCallCounts, AiCreditPack, NewAiCreditPack } from '../../domain/ai-credits.js';
import { mergeModelTotals, type ModelTotals } from '../../domain/assistant-usage.js';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { toModelTotals } from '../assistant-runs/index.js';

import type { AiCreditRepository, CreditShop } from './ai-credit.repository.js';

const SHOP_SELECT = { id: true, name: true, tenantId: true, timezone: true } as const;

export class AiCreditPrismaRepository implements AiCreditRepository {
  constructor(private readonly database: PrismaClient) {}

  async countCalls(shopId: string, from: Date, to: Date): Promise<AiCallCounts> {
    const createdAt = { gte: from, lt: to };
    const [reception, diagnosis, chat] = await Promise.all([
      this.database.intakeDraft.count({ where: { shopId, createdAt } }),
      this.database.dictationRun.count({ where: { shopId, createdAt } }),
      this.database.assistantRun.count({ where: { shopId, createdAt, task: 'chat' } }),
    ]);
    return { reception, diagnosis, chat };
  }

  async modelTotals(shopId: string, from: Date, to: Date): Promise<ModelTotals[]> {
    const query = {
      by: ['model' as const],
      where: { shopId, createdAt: { gte: from, lt: to } },
      _count: { _all: true as const },
      _sum: {
        inputTokens: true as const,
        outputTokens: true as const,
        cacheReadTokens: true as const,
      },
    };
    const groups = await Promise.all([
      this.database.intakeDraft.groupBy(query),
      this.database.dictationRun.groupBy(query),
      this.database.assistantRun.groupBy(query),
    ]);
    return mergeModelTotals(groups.flat().map(toModelTotals));
  }

  async addPack(shopId: string, input: NewAiCreditPack): Promise<AiCreditPack> {
    return this.database.aiCreditPack.create({ data: { ...input, shopId } });
  }

  listPacks(shopId: string, month: string): Promise<AiCreditPack[]> {
    return this.database.aiCreditPack.findMany({
      where: { shopId, month },
      orderBy: { createdAt: 'asc' },
    });
  }

  listShops(): Promise<CreditShop[]> {
    return this.database.shop.findMany({ select: SHOP_SELECT, orderBy: { name: 'asc' } });
  }

  findShopByTenant(tenantId: string): Promise<CreditShop | null> {
    return this.database.shop.findUnique({ where: { tenantId }, select: SHOP_SELECT });
  }
}
