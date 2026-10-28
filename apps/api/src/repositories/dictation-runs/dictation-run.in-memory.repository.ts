import { totalsByModel, type ModelTotals } from '../../domain/assistant-usage.js';

import type {
  DictationRun,
  DictationRunRepository,
  NewDictationRun,
} from './dictation-run.repository.js';

/** In-memory implementation for tests. */
export class DictationRunInMemoryRepository implements DictationRunRepository {
  readonly runs: DictationRun[] = [];
  /** When set, `create` rejects with it, to test what the services do when a write fails. */
  failure: Error | null = null;

  create(shopId: string, input: NewDictationRun): Promise<DictationRun> {
    if (this.failure) {
      return Promise.reject(this.failure);
    }
    const run = {
      ...input,
      id: `dictation-run-${String(this.runs.length + 1)}`,
      shopId,
      createdAt: new Date(),
    };
    this.runs.push(run);
    return Promise.resolve(run);
  }

  totalsByModelSince(shopId: string, since: Date): Promise<ModelTotals[]> {
    return Promise.resolve(
      totalsByModel(this.runs.filter((run) => run.shopId === shopId && run.createdAt >= since))
    );
  }
}
