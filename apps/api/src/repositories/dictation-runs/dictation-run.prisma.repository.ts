import type { ModelTotals } from '../../domain/assistant-usage.js';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { toModelTotals } from '../assistant-runs/index.js';

import type {
  DictationRun,
  DictationRunRepository,
  NewDictationRun,
} from './dictation-run.repository.js';

export class DictationRunPrismaRepository implements DictationRunRepository {
  constructor(private readonly database: PrismaClient) {}

  async create(shopId: string, input: NewDictationRun): Promise<DictationRun> {
    const row = await this.database.dictationRun.create({ data: { ...input, shopId } });
    return { ...row, profile: input.profile, createdById: input.createdById };
  }

  async totalsByModelSince(shopId: string, since: Date): Promise<ModelTotals[]> {
    const groups = await this.database.dictationRun.groupBy({
      by: ['model'],
      where: { shopId, createdAt: { gte: since } },
      _count: { _all: true },
      _sum: { inputTokens: true, outputTokens: true, cacheReadTokens: true },
    });
    return groups.map(toModelTotals);
  }
}
