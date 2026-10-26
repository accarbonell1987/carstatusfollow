import { describe, expect, it } from 'vitest';

import { DictationRunInMemoryRepository } from '../repositories/dictation-runs/index.js';
import { IntakeDraftInMemoryRepository } from '../repositories/intake-drafts/index.js';

import { IntakeLearningService } from './intake-learning.service.js';

const now = new Date('2026-10-25T12:00:00Z');
const DAY_MS = 24 * 60 * 60 * 1000;

const usage = { model: 'claude-test', inputTokens: 1000, outputTokens: 200, cacheReadTokens: 50 };

describe('the assistant usage', () => {
  const setup = () => {
    const dictationRuns = new DictationRunInMemoryRepository();
    const service = new IntakeLearningService(new IntakeDraftInMemoryRepository(), {
      orders: { findReception: () => Promise.resolve(null) },
      intakes: { find: () => Promise.resolve(null) },
      dictationRuns,
      now: () => now,
    });
    return { dictationRuns, service };
  };

  it("adds the shop's dictation runs of the period to the tokens", async () => {
    const { dictationRuns, service } = setup();
    await dictationRuns.create('shop-1', { ...usage, profile: 'diagnosis', createdById: 'u1' });
    await dictationRuns.create('shop-1', { ...usage, profile: 'diagnosis', createdById: 'u1' });
    await dictationRuns.create('shop-2', { ...usage, profile: 'diagnosis', createdById: 'u2' });

    const result = await service.usage('shop-1', 30);

    expect(result.drafts).toBe(0);
    expect(result.tokens).toEqual({ input: 2000, output: 400, cacheRead: 100 });
  });

  it('leaves out the runs from before the period', async () => {
    const { dictationRuns, service } = setup();
    await dictationRuns.create('shop-1', { ...usage, profile: 'diagnosis', createdById: 'u1' });
    const [old] = dictationRuns.runs;
    if (old) {
      old.createdAt = new Date(now.getTime() - 10 * DAY_MS);
    }

    const week = await service.usage('shop-1', 7);
    const month = await service.usage('shop-1', 30);

    expect(week.tokens).toEqual({ input: 0, output: 0, cacheRead: 0 });
    expect(month.tokens).toEqual({ input: 1000, output: 200, cacheRead: 50 });
  });
});
