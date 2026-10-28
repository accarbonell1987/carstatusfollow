import { describe, expect, it } from 'vitest';

import type { Fetch } from '../lib/provider-request.js';

import type { ChatCompletionsDialect } from './openai-compatible-chat.js';
import { OpenAiCompatibleStructuredModel } from './openai-compatible-structured-model.js';
import type { StructuredModelRequest } from './structured-model.js';

class ProfileFailed extends Error {}

const SCHEMA = { type: 'object', properties: { complaint: { type: 'string' } } };

const request = (runTool: StructuredModelRequest['runTool']): StructuredModelRequest => ({
  apiKey: 'shop-key',
  model: 'gpt-5.6-luna',
  system: { base: 'BASE', shop: 'SHOP', examples: null },
  tools: [
    {
      name: 'search_parts',
      description: 'Search',
      input_schema: { type: 'object', properties: {}, additionalProperties: false },
    },
  ],
  outputSchema: SCHEMA,
  message: {
    text: 'Service',
    images: [
      { data: new Uint8Array([1, 2, 3]), contentType: 'image/jpeg' },
      { data: new Uint8Array([1]), contentType: 'image/heic' },
    ],
  },
  runTool,
  failure: (reason) => new ProfileFailed(reason),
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
  return new OpenAiCompatibleStructuredModel({
    provider: dialect === 'openai' ? 'OpenAI' : 'DeepSeek',
    baseUrl: 'https://llm.test/v1',
    dialect,
    fetchFn,
  });
}

const toolCall = (id: string, query: string) => ({
  id,
  type: 'function',
  function: { name: 'search_parts', arguments: JSON.stringify({ query }) },
});

describe('OpenAiCompatibleStructuredModel', () => {
  it('runs the lookups the model asks for, then reads its answer in the schema', async () => {
    const { bodies, fetchFn } = scripted([
      {
        finish_reason: 'tool_calls',
        tool_calls: [toolCall('c1', 'filtro'), toolCall('c2', 'roto')],
      },
      { content: '{"complaint":"Service"}' },
    ]);
    const asked: unknown[] = [];

    const result = await modelFor(fetchFn).generate(
      request((_name, input) => {
        asked.push(input);
        return (input as { query: string }).query === 'roto'
          ? Promise.reject(new Error('Lookup failed'))
          : Promise.resolve('p-1 | Filtro');
      })
    );

    expect(result.output).toEqual({ complaint: 'Service' });
    expect(result.usage).toEqual({
      model: 'gpt-5.6-luna-2026-09-01',
      inputTokens: 120,
      outputTokens: 20,
      cacheReadTokens: 80,
    });
    expect(asked).toEqual([{ query: 'filtro' }, { query: 'roto' }]);
    const [first, second] = bodies;
    expect(first).toMatchObject({
      model: 'gpt-5.6-luna',
      reasoning_effort: 'medium',
      response_format: { type: 'json_schema', json_schema: { strict: true, schema: SCHEMA } },
      tools: [{ type: 'function', function: { name: 'search_parts', strict: true } }],
      messages: [
        { role: 'system', content: 'BASE\n\nSHOP' },
        {
          role: 'user',
          // The HEIC photo is left out; the text goes after the photos.
          content: [
            { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,AQID' } },
            { type: 'text', text: 'Service' },
          ],
        },
      ],
    });
    expect((second?.['messages'] as unknown[]).slice(2)).toEqual([
      {
        role: 'assistant',
        content: null,
        tool_calls: [toolCall('c1', 'filtro'), toolCall('c2', 'roto')],
      },
      { role: 'tool', tool_call_id: 'c1', content: 'p-1 | Filtro' },
      { role: 'tool', tool_call_id: 'c2', content: 'Error: Lookup failed' },
    ]);
  });

  it('gives DeepSeek the schema in the instructions and its thinking back between calls', async () => {
    const { bodies, fetchFn } = scripted([
      { tool_calls: [toolCall('c1', 'filtro')], reasoning_content: 'Busco el filtro.' },
      { content: '{"complaint":"Service"}' },
    ]);

    await modelFor(fetchFn, 'deepseek').generate(request(() => Promise.resolve('p-1')));

    const [first, second] = bodies;
    expect(first).toMatchObject({
      max_tokens: 16000,
      reasoning_effort: 'high',
      response_format: { type: 'json_object' },
    });
    const [system] = first?.['messages'] as { content: string }[];
    expect(system?.content).toContain(JSON.stringify(SCHEMA));
    expect(JSON.stringify(first?.['tools'])).not.toContain('strict');
    expect((second?.['messages'] as unknown[])[2]).toMatchObject({
      role: 'assistant',
      reasoning_content: 'Busco el filtro.',
    });
  });

  it("fails through the view's own error when the answer is unusable", async () => {
    const lookup = () => Promise.resolve('');
    await expect(
      modelFor(scripted([{ content: '{"complaint":', finish_reason: 'length' }]).fetchFn).generate(
        request(lookup)
      )
    ).rejects.toThrow(new ProfileFailed('the answer was cut short'));
    await expect(
      modelFor(scripted([{ content: 'not json' }]).fetchFn).generate(request(lookup))
    ).rejects.toThrow(new ProfileFailed('the answer did not follow the schema'));
    await expect(
      modelFor(
        scripted(Array.from({ length: 6 }, () => ({ tool_calls: [toolCall('c', 'x')] }))).fetchFn
      ).generate(request(lookup))
    ).rejects.toThrow(new ProfileFailed('too many lookups'));
  });
});
