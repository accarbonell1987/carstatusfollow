import type {
  DictationRun,
  DictationRunRepository,
  DictationRunTotals,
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

  totalsSince(shopId: string, since: Date): Promise<DictationRunTotals> {
    const runs = this.runs.filter((run) => run.shopId === shopId && run.createdAt >= since);
    const sum = (tokens: (run: DictationRun) => number) =>
      runs.reduce((total, run) => total + tokens(run), 0);
    return Promise.resolve({
      runs: runs.length,
      inputTokens: sum((run) => run.inputTokens),
      outputTokens: sum((run) => run.outputTokens),
      cacheReadTokens: sum((run) => run.cacheReadTokens),
    });
  }
}
