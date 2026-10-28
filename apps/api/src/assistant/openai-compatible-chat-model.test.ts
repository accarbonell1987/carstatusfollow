import { describe, expect, it } from 'vitest';

import type { Fetch } from '../lib/provider-request.js';

import { CHAT_OUTPUT_SCHEMA, type ChatModelRequest } from './chat-model.js';
import { OpenAiCompatibleChatModel } from './openai-compatible-chat-model.js';
import type { ChatCompletionsDialect } from './openai-compatible-chat.js';

class ChatFailed extends Error {}

const request = (runTool: ChatModelRequest['runTool']): ChatModelRequest => ({
  apiKey: 'shop-key',
  model: 'gpt-5.6-luna',
  system: 'SYSTEM',
  messages: [
    { role: 'user', text: '¿Cuántas órdenes abiertas hay?' },
    { role: 'assistant', text: 'Hay 3.' },
    { role: 'user', text: '¿Y la del Gol?' },
  ],
  tools: [
    {
      name: 'search_orders',
      description: 'Search',
      input_schema: { type: 'object', properties: {}, additionalProperties: false },
    },
  ],
  runTool,
  failure: (reason) => new ChatFailed(reason),
});

interface Turn {
  content?: string | null;
  finish_reason?: string;
  tool_calls?: unknown[];
  reasoning_content?: string;
}

/** A provider that answers from a script and remembers each request as it was sent. */
function scripted(turns: Turn[]) {
  const bodies: Record<string, unknown>[] = [];
  const fetchFn: Fetch = (_input, init) => {
    bodies.push(JSON.parse(init?.body as string) as Record<string, unknown>);
    const turn = turns.shift();
    if (!turn) {
      throw new Error('No more scripted turns');
    }
    const { finish_reason: finishReason = 'stop', ...message } = turn;
    return Promise.resolve(
      new Response(
        JSON.stringify({
          model: 'gpt-5.6-luna-2026-09-01',
          choices: [{ finish_reason: finishReason, message: { content: null, ...message } }],
          usage: { prompt_tokens: 100, completion_tokens: 10, prompt_cache_hit_tokens: 40 },
        }),
        { status: 200 }
      )
    );
  };
  return { bodies, fetchFn };
}

function modelFor(fetchFn: Fetch, dialect: ChatCompletionsDialect = 'openai') {
  return new OpenAiCompatibleChatModel({
    provider: dialect === 'openai' ? 'OpenAI' : 'DeepSeek',
    baseUrl: 'https://llm.test/v1',
    dialect,
    fetchFn,
  });
}

const toolCall = (id: string, query: string) => ({
  id,
  type: 'function',
  function: { name: 'search_orders', arguments: JSON.stringify({ query }) },
});

const ANSWER =
  '{"answer":"La orden del Gol está lista.","links":[{"kind":"order","id":"o-1","label":"Orden #12"}]}';

describe('OpenAiCompatibleChatModel', () => {
  it('sends the history in order, runs the lookups, then reads answer and links', async () => {
    const { bodies, fetchFn } = scripted([
      { finish_reason: 'tool_calls', tool_calls: [toolCall('c1', 'gol')] },
      { content: ANSWER },
    ]);
    const asked: unknown[] = [];

    const result = await modelFor(fetchFn).chat(
      request((name, input) => {
        asked.push({ name, input });
        return Promise.resolve('o-1 | Gol | lista');
      })
    );

    expect(asked).toEqual([{ name: 'search_orders', input: { query: 'gol' } }]);
    expect(result).toEqual({
      answer: 'La orden del Gol está lista.',
      links: [{ kind: 'order', id: 'o-1', label: 'Orden #12' }],
      usage: {
        model: 'gpt-5.6-luna-2026-09-01',
        inputTokens: 120,
        outputTokens: 20,
        cacheReadTokens: 80,
      },
    });
    const [first, second] = bodies;
    expect(first).toMatchObject({
      model: 'gpt-5.6-luna',
      response_format: {
        type: 'json_schema',
        json_schema: { strict: true, schema: CHAT_OUTPUT_SCHEMA },
      },
      tools: [{ type: 'function', function: { name: 'search_orders', strict: true } }],
      messages: [
        { role: 'system', content: 'SYSTEM' },
        { role: 'user', content: '¿Cuántas órdenes abiertas hay?' },
        { role: 'assistant', content: 'Hay 3.' },
        { role: 'user', content: '¿Y la del Gol?' },
      ],
    });
    expect((second?.['messages'] as unknown[]).slice(4)).toEqual([
      { role: 'assistant', content: null, tool_calls: [toolCall('c1', 'gol')] },
      { role: 'tool', tool_call_id: 'c1', content: 'o-1 | Gol | lista' },
    ]);
  });

  it('gives DeepSeek the schema in the instructions and its thinking back between calls', async () => {
    const { bodies, fetchFn } = scripted([
      { tool_calls: [toolCall('c1', 'gol')], reasoning_content: 'Busco la orden.' },
      { content: ANSWER },
    ]);

    const result = await modelFor(fetchFn, 'deepseek').chat(request(() => Promise.resolve('o-1')));

    expect(result.links).toEqual([{ kind: 'order', id: 'o-1', label: 'Orden #12' }]);
    const [first, second] = bodies;
    expect(first).toMatchObject({ response_format: { type: 'json_object' } });
    const [system] = first?.['messages'] as { content: string }[];
    expect(system?.content).toContain(JSON.stringify(CHAT_OUTPUT_SCHEMA));
    expect((second?.['messages'] as unknown[])[4]).toMatchObject({
      role: 'assistant',
      reasoning_content: 'Busco la orden.',
    });
  });

  it("fails through the chat's own error when the answer is unusable", async () => {
    const lookup = () => Promise.resolve('');
    await expect(
      modelFor(scripted([{ content: '{"answer":', finish_reason: 'length' }]).fetchFn).chat(
        request(lookup)
      )
    ).rejects.toThrow(new ChatFailed('the answer was cut short'));
    await expect(
      modelFor(scripted([{ content: 'not json' }]).fetchFn).chat(request(lookup))
    ).rejects.toThrow(new ChatFailed('the answer did not follow the schema'));
    await expect(
      modelFor(scripted([{ content: '{"links":[]}' }]).fetchFn).chat(request(lookup))
    ).rejects.toThrow(new ChatFailed('the answer did not follow the schema'));
    await expect(
      modelFor(
        scripted(Array.from({ length: 6 }, () => ({ tool_calls: [toolCall('c', 'x')] }))).fetchFn
      ).chat(request(lookup))
    ).rejects.toThrow(new ChatFailed('too many lookups'));
  });
});
