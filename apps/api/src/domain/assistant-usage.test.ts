import { describe, expect, it } from 'vitest';

import { sumTokens, taskUsage, totalsByModel } from './assistant-usage.js';
import { providerOfModel } from './language-model.js';

const call = (model: string, inputTokens = 100) => ({
  model,
  inputTokens,
  outputTokens: 10,
  cacheReadTokens: 50,
});

describe('totalsByModel and taskUsage', () => {
  it('adds up each model and puts the most used first', () => {
    const usage = taskUsage(
      'summary',
      totalsByModel([call('deepseek-flash'), call('claude-opus-5-5'), call('deepseek-flash', 40)])
    );

    expect(usage).toEqual([
      {
        task: 'summary',
        provider: 'deepseek',
        model: 'deepseek-flash',
        runs: 2,
        tokens: { input: 140, output: 20, cacheRead: 100 },
      },
      {
        task: 'summary',
        provider: 'claude',
        model: 'claude-opus-5-5',
        runs: 1,
        tokens: { input: 100, output: 10, cacheRead: 50 },
      },
    ]);
    expect(sumTokens(usage)).toEqual({ input: 240, output: 30, cacheRead: 150 });
  });

  it('leaves out a model without calls', () => {
    expect(
      taskUsage('question', [
        { model: 'gpt-5.6-luna', runs: 0, inputTokens: 0, outputTokens: 0, cacheReadTokens: 0 },
      ])
    ).toEqual([]);
  });
});

describe('providerOfModel', () => {
  it('reads the provider from the id it gave back', () => {
    expect(providerOfModel('claude-opus-5-5-20261001')).toBe('claude');
    expect(providerOfModel('gpt-5.6-terra-2026-09-01')).toBe('openai');
    expect(providerOfModel('deepseek-flash')).toBe('deepseek');
    expect(providerOfModel('mystery-1')).toBeNull();
  });
});
