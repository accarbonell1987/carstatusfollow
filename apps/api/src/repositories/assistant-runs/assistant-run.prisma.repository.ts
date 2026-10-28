import type { HistoryTask, ModelTotals } from '../../domain/assistant-usage.js';
import type { PrismaClient } from '../../generated/prisma/client.js';

import type {
  AssistantRun,
  AssistantRunRepository,
  NewAssistantRun,
  TaskModelTotals,
} from './assistant-run.repository.js';

/** A `groupBy` row of a run table, as the usage counts it. */
interface GroupedRuns {
  model: string;
  _count: { _all: number };
  _sum: {
    inputTokens: number | null;
    outputTokens: number | null;
    cacheReadTokens: number | null;
  };
}

export function toModelTotals({ model, _count, _sum }: GroupedRuns): ModelTotals {
  return {
    model,
    runs: _count._all,
    inputTokens: _sum.inputTokens ?? 0,
    outputTokens: _sum.outputTokens ?? 0,
    cacheReadTokens: _sum.cacheReadTokens ?? 0,
  };
}

export class AssistantRunPrismaRepository implements AssistantRunRepository {
  constructor(private readonly database: PrismaClient) {}

  async create(shopId: string, input: NewAssistantRun): Promise<AssistantRun> {
    const row = await this.database.assistantRun.create({ data: { ...input, shopId } });
    return { ...row, task: input.task, createdById: input.createdById };
  }

  async totalsSince(shopId: string, since: Date): Promise<TaskModelTotals[]> {
    const groups = await this.database.assistantRun.groupBy({
      by: ['task', 'model'],
      where: { shopId, createdAt: { gte: since } },
      _count: { _all: true },
      _sum: { inputTokens: true, outputTokens: true, cacheReadTokens: true },
    });
    return groups.map((group) => ({
      ...toModelTotals(group),
      task: group.task as HistoryTask,
    }));
  }
}
