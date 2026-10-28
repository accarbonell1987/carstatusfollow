import { totalsByModel } from '../../domain/assistant-usage.js';

import type {
  AssistantRun,
  AssistantRunRepository,
  NewAssistantRun,
  TaskModelTotals,
} from './assistant-run.repository.js';

/** In-memory implementation for tests. */
export class AssistantRunInMemoryRepository implements AssistantRunRepository {
  readonly runs: AssistantRun[] = [];
  /** When set, `create` rejects with it, to test what the services do when a write fails. */
  failure: Error | null = null;

  create(shopId: string, input: NewAssistantRun): Promise<AssistantRun> {
    if (this.failure) {
      return Promise.reject(this.failure);
    }
    const run = {
      ...input,
      id: `assistant-run-${String(this.runs.length + 1)}`,
      shopId,
      createdAt: new Date(),
    };
    this.runs.push(run);
    return Promise.resolve(run);
  }

  totalsSince(shopId: string, since: Date): Promise<TaskModelTotals[]> {
    const runs = this.runs.filter((run) => run.shopId === shopId && run.createdAt >= since);
    const tasks = [...new Set(runs.map((run) => run.task))];
    return Promise.resolve(
      tasks.flatMap((task) =>
        totalsByModel(runs.filter((run) => run.task === task)).map((total) => ({
          ...total,
          task,
        }))
      )
    );
  }
}
