import type { PrismaClient } from '../../generated/prisma/client.js';

import type {
  DictationRun,
  DictationRunRepository,
  DictationRunTotals,
  NewDictationRun,
} from './dictation-run.repository.js';

export class DictationRunPrismaRepository implements DictationRunRepository {
  constructor(private readonly database: PrismaClient) {}

  async create(shopId: string, input: NewDictationRun): Promise<DictationRun> {
    const row = await this.database.dictationRun.create({ data: { ...input, shopId } });
    return { ...row, profile: input.profile, createdById: input.createdById };
  }

  async totalsSince(shopId: string, since: Date): Promise<DictationRunTotals> {
    const { _count, _sum } = await this.database.dictationRun.aggregate({
      where: { shopId, createdAt: { gte: since } },
      _count: { _all: true },
      _sum: { inputTokens: true, outputTokens: true, cacheReadTokens: true },
    });
    return {
      runs: _count._all,
      inputTokens: _sum.inputTokens ?? 0,
      outputTokens: _sum.outputTokens ?? 0,
      cacheReadTokens: _sum.cacheReadTokens ?? 0,
    };
  }
}
