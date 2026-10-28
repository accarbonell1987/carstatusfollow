import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';

import { CHAT_OUTPUT_SCHEMA, type ChatModelRequest } from './chat-model.js';
import { ClaudeChatModel } from './claude-chat-model.js';

class ChatFailed extends Error {}

type Response = Partial<Anthropic.Beta.BetaMessage>;
type Call = Record<string, unknown> & { messages: unknown[] };

/** A client that answers from a script and remembers what it was asked. */
function scriptedClient(responses: Response[]) {
  const calls: Call[] = [];
  const client = {
    beta: {
      messages: {
        create: (params: Call) => {
          // The loop appends to the same array; copy it as it was at this call.
          calls.push({ ...params, messages: structuredClone(params.messages) });
          const next = responses.shift();
          if (!next) {
            throw new Error('No more scripted responses');
          }
          return Promise.resolve({
            model: 'claude-opus-5-5',
            usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 3 },
            ...next,
          });
        },
      },
    },
  };
  return { client: client as unknown as Anthropic, calls };
}

const request = (runTool: ChatModelRequest['runTool']): ChatModelRequest => ({
  apiKey: 'sk-ant-test',
  model: 'claude-opus-5-5',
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

const text = (value: string) =>
  [{ type: 'text', text: value }] as Anthropic.Beta.BetaContentBlock[];

describe('ClaudeChatModel', () => {
  it('sends the history in order, runs the lookups Claude asks for, then reads answer and links', async () => {
    const { client, calls } = scriptedClient([
      {
        stop_reason: 'tool_use',
        content: [
          { type: 'tool_use', id: 'call-1', name: 'search_orders', input: { query: 'gol' } },
        ] as Anthropic.Beta.BetaContentBlock[],
      },
      {
        stop_reason: 'end_turn',
        content: text(
          '{"answer":"La orden del Gol está lista.","links":[{"kind":"order","id":"o-1","label":"Orden #12"}]}'
        ),
      },
    ]);
    const asked: unknown[] = [];

    const result = await new ClaudeChatModel({ createClient: () => client }).chat(
      request((name, input) => {
        asked.push({ name, input });
        return Promise.resolve('o-1 | Gol | lista');
      })
    );

    expect(asked).toEqual([{ name: 'search_orders', input: { query: 'gol' } }]);
    expect(result).toEqual({
      answer: 'La orden del Gol está lista.',
      links: [{ kind: 'order', id: 'o-1', label: 'Orden #12' }],
      usage: { model: 'claude-opus-5-5', inputTokens: 20, outputTokens: 10, cacheReadTokens: 6 },
    });
    const [first, second] = calls as [Call, Call];
    expect(first).toMatchObject({
      model: 'claude-opus-5-5',
      output_config: { format: { type: 'json_schema', schema: CHAT_OUTPUT_SCHEMA } },
      system: [{ type: 'text', text: 'SYSTEM', cache_control: { type: 'ephemeral' } }],
      tools: [{ name: 'search_orders', strict: true }],
      messages: [
        { role: 'user', content: '¿Cuántas órdenes abiertas hay?' },
        { role: 'assistant', content: 'Hay 3.' },
        { role: 'user', content: '¿Y la del Gol?' },
      ],
    });
    expect(second.messages.slice(3)).toEqual([
      {
        role: 'assistant',
        content: [
          { type: 'tool_use', id: 'call-1', name: 'search_orders', input: { query: 'gol' } },
        ],
      },
      {
        role: 'user',
        content: [{ type: 'tool_result', tool_use_id: 'call-1', content: 'o-1 | Gol | lista' }],
      },
    ]);
  });

  it('fails with the error the caller built when the answer is unusable', async () => {
    const lookup = () => Promise.resolve('');
    const chat = (responses: Response[]) =>
      new ClaudeChatModel({ createClient: () => scriptedClient(responses).client }).chat(
        request(lookup)
      );

    await expect(chat([{ stop_reason: 'refusal', content: [] }])).rejects.toThrow(
      new ChatFailed('Claude declined the request')
    );
    await expect(chat([{ stop_reason: 'end_turn', content: text('Hola') }])).rejects.toThrow(
      new ChatFailed('the answer did not follow the schema')
    );
    await expect(
      chat([{ stop_reason: 'end_turn', content: text('{"answer":"Hola"}') }])
    ).rejects.toThrow(new ChatFailed('the answer did not follow the schema'));
    await expect(
      chat(
        Array.from({ length: 6 }, () => ({
          stop_reason: 'tool_use' as const,
          content: [
            { type: 'tool_use', id: 'c', name: 'search_orders', input: {} },
          ] as Anthropic.Beta.BetaContentBlock[],
        }))
      )
    ).rejects.toThrow(new ChatFailed('too many lookups'));
  });
});
