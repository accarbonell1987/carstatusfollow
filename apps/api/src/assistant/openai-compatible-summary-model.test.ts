import { describe, expect, it } from 'vitest';

import type { Fetch } from '../lib/provider-request.js';

import type { ChatCompletionsDialect } from './openai-compatible-chat.js';
import { OpenAiCompatibleSummaryModel } from './openai-compatible-summary-model.js';
import type { SummaryModelRequest } from './summary-model.js';

const SCHEMA = { type: 'object', properties: { summary: { type: 'string' } } };

const request = (changes: Partial<SummaryModelRequest> = {}): SummaryModelRequest => ({
  apiKey: 'shop-key',
  model: 'gpt-5.6-luna',
  system: 'SYSTEM',
  history: 'HISTORY',
  outputSchema: SCHEMA,
  ...changes,
});

function completion(content: string | null, finishReason = 'stop', extra = {}) {
  return JSON.stringify({
    model: 'gpt-5.6-luna-2026-09-01',
    choices: [{ finish_reason: finishReason, message: { content, ...extra } }],
    usage: {
      prompt_tokens: 100,
      completion_tokens: 20,
      prompt_tokens_details: { cached_tokens: 60 },
    },
  });
}

function answering(status: number, body: string) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchFn: Fetch = (input, init) => {
    const url = input instanceof Request ? input.url : input instanceof URL ? input.href : input;
    calls.push({ url, init: init ?? {} });
    return Promise.resolve(new Response(body, { status }));
  };
  return { calls, fetchFn };
}

function modelFor(fetchFn: Fetch, dialect: ChatCompletionsDialect = 'openai') {
  return new OpenAiCompatibleSummaryModel({
    provider: dialect === 'openai' ? 'OpenAI' : 'DeepSeek',
    baseUrl: 'https://llm.test/v1',
    dialect,
    fetchFn,
  });
}

const bodyOf = (calls: { init: RequestInit }[]) =>
  JSON.parse(calls[0]?.init.body as string) as Record<string, unknown>;

describe('OpenAiCompatibleSummaryModel', () => {
  it('asks OpenAI to follow the schema, with the instructions and the history first', async () => {
    const { calls, fetchFn } = answering(200, completion('{"summary":"Bien"}'));

    const result = await modelFor(fetchFn).summarize(request());

    expect(calls[0]?.url).toBe('https://llm.test/v1/chat/completions');
    expect(calls[0]?.init.headers).toMatchObject({ Authorization: 'Bearer shop-key' });
    expect(bodyOf(calls)).toMatchObject({
      model: 'gpt-5.6-luna',
      max_completion_tokens: 4000,
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'answer', strict: true, schema: SCHEMA },
      },
      messages: [
        { role: 'system', content: 'SYSTEM' },
        { role: 'user', content: 'HISTORY' },
      ],
    });
    expect(result.output).toEqual({ summary: 'Bien' });
    // Counted like Claude's: the cached part apart from the rest of the input.
    expect(result.usage).toEqual({
      model: 'gpt-5.6-luna-2026-09-01',
      inputTokens: 40,
      outputTokens: 20,
      cacheReadTokens: 60,
    });
  });

  it('puts the question after the history, so the history stays cached', async () => {
    const { calls, fetchFn } = answering(200, completion('{"answer":"Sí"}'));

    await modelFor(fetchFn).summarize(request({ question: '¿Qué aceite usa?' }));

    expect(bodyOf(calls)).toMatchObject({
      messages: [{}, { role: 'user', content: 'HISTORY\n\nQuestion: ¿Qué aceite usa?' }],
    });
  });

  it('gives DeepSeek the schema in the instructions, since it only promises JSON', async () => {
    const { calls, fetchFn } = answering(
      200,
      JSON.stringify({
        model: 'deepseek-flash',
        choices: [{ finish_reason: 'stop', message: { content: '{"summary":"Bien"}' } }],
        usage: { prompt_tokens: 50, completion_tokens: 10, prompt_cache_hit_tokens: 30 },
      })
    );

    const result = await modelFor(fetchFn, 'deepseek').summarize(
      request({ model: 'deepseek-flash' })
    );

    const body = bodyOf(calls);
    expect(body).toMatchObject({
      model: 'deepseek-flash',
      max_tokens: 4000,
      response_format: { type: 'json_object' },
    });
    const [system] = body['messages'] as { content: string }[];
    expect(system?.content).toContain('SYSTEM');
    expect(system?.content).toContain(JSON.stringify(SCHEMA));
    expect(result.usage).toMatchObject({ inputTokens: 20, cacheReadTokens: 30 });
  });

  it('turns a key without access or credit into the provider key error', async () => {
    for (const [status, body] of [
      [401, 'invalid key'],
      [402, 'Insufficient Balance'],
      [429, '{"error":{"code":"insufficient_quota"}}'],
    ] as const) {
      await expect(
        modelFor(answering(status, body).fetchFn).summarize(request())
      ).rejects.toMatchObject({
        code: 'AI_PROVIDER_KEY_REJECTED',
        details: { provider: 'OpenAI' },
      });
    }
  });

  it('fails the summary or the answer when the provider cannot give one', async () => {
    await expect(
      modelFor(answering(503, 'busy').fetchFn).summarize(request())
    ).rejects.toMatchObject({ code: 'AI_SUMMARY_FAILED' });
    await expect(
      modelFor(answering(200, completion('{"answer":', 'length')).fetchFn).summarize(
        request({ question: '¿Y los frenos?' })
      )
    ).rejects.toMatchObject({ code: 'AI_ANSWER_FAILED' });
    await expect(
      modelFor(answering(200, completion(null, 'stop', { refusal: 'No.' })).fetchFn).summarize(
        request()
      )
    ).rejects.toMatchObject({ code: 'AI_SUMMARY_FAILED' });
    // DeepSeek can answer empty in JSON mode.
    await expect(
      modelFor(answering(200, completion('')).fetchFn, 'deepseek').summarize(request())
    ).rejects.toMatchObject({ code: 'AI_SUMMARY_FAILED' });
    await expect(
      modelFor(answering(200, '<html>').fetchFn).summarize(request())
    ).rejects.toMatchObject({ code: 'AI_SUMMARY_FAILED' });
  });
});
