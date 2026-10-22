import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';

import { ClaudeSummaryModel } from './claude-summary-model.js';
import type { SummaryModelRequest } from './summary-model.js';

/** A client that answers with this text and remembers what it was asked. */
function answeringClient(text: string, stopReason = 'end_turn') {
  const calls: Record<string, unknown>[] = [];
  const client = {
    beta: {
      messages: {
        create: (params: Record<string, unknown>) => {
          calls.push(params);
          return Promise.resolve({
            model: 'claude-opus-5-5',
            stop_reason: stopReason,
            content: [{ type: 'text', text }],
            usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 3 },
          });
        },
      },
    },
  };
  return { client: client as unknown as Anthropic, calls };
}

const request = (changes: Partial<SummaryModelRequest> = {}): SummaryModelRequest => ({
  apiKey: 'sk-ant-test',
  system: 'SYSTEM',
  history: 'HISTORY',
  outputSchema: { type: 'object' },
  ...changes,
});

describe('ClaudeSummaryModel', () => {
  it('sends the history as the message to summarize', async () => {
    const { client, calls } = answeringClient('{"summary":"Bien","alerts":[]}');
    const model = new ClaudeSummaryModel({ model: 'claude-opus-5-5', createClient: () => client });

    const result = await model.summarize(request());

    expect(calls[0]).toMatchObject({
      system: [{ text: 'SYSTEM', cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: 'HISTORY' }],
    });
    expect(result.output).toEqual({ summary: 'Bien', alerts: [] });
    expect(result.usage).toMatchObject({ inputTokens: 10, outputTokens: 5, cacheReadTokens: 3 });
  });

  it('caches the history and asks the question after it', async () => {
    const { client, calls } = answeringClient('{"answer":"Sí","orderNumbers":[3]}');
    const model = new ClaudeSummaryModel({ model: 'claude-opus-5-5', createClient: () => client });

    await model.summarize(request({ question: '¿Qué aceite usa?' }));

    expect(calls[0]).toMatchObject({
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: 'HISTORY', cache_control: { type: 'ephemeral' } },
            { type: 'text', text: 'Question: ¿Qué aceite usa?' },
          ],
        },
      ],
    });
  });

  it('fails as an answer, not a summary, when a question is cut short', async () => {
    const { client } = answeringClient('{"answer":', 'max_tokens');
    const model = new ClaudeSummaryModel({ model: 'claude-opus-5-5', createClient: () => client });

    await expect(model.summarize(request({ question: '¿Qué aceite usa?' }))).rejects.toMatchObject({
      code: 'AI_ANSWER_FAILED',
    });
    await expect(model.summarize(request())).rejects.toMatchObject({ code: 'AI_SUMMARY_FAILED' });
  });
});
