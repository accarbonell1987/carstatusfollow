import type Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';

import { ClaudeIntakeModel } from './claude-intake-model.js';
import type { IntakeModelRequest } from './intake-model.js';

type Response = Partial<Anthropic.Beta.BetaMessage>;
type Call = Record<string, unknown> & {
  messages: { role: string; content: { type: string }[] | string }[];
};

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

const request = (runTool: IntakeModelRequest['runTool']): IntakeModelRequest => ({
  apiKey: 'sk-ant-test',
  system: { base: 'BASE', shop: 'SHOP', examples: 'EXAMPLES' },
  tools: [
    {
      name: 'search_parts',
      description: 'Search',
      input_schema: { type: 'object', properties: {}, additionalProperties: false },
    },
  ],
  outputSchema: { type: 'object' },
  message: {
    text: 'Service',
    images: [
      { data: new Uint8Array([1, 2, 3]), contentType: 'image/jpeg' },
      { data: new Uint8Array([1]), contentType: 'image/heic' },
    ],
  },
  runTool,
});

describe('ClaudeIntakeModel', () => {
  it('runs the lookups Claude asks for, then reads its structured answer', async () => {
    const { client, calls } = scriptedClient([
      {
        stop_reason: 'tool_use',
        content: [
          { type: 'tool_use', id: 'call-1', name: 'search_parts', input: { query: 'filtro' } },
          { type: 'tool_use', id: 'call-2', name: 'search_parts', input: { query: 'roto' } },
        ] as Anthropic.Beta.BetaContentBlock[],
      },
      {
        stop_reason: 'end_turn',
        content: [
          { type: 'text', text: '{"complaint":"Service"}' },
        ] as Anthropic.Beta.BetaContentBlock[],
      },
    ]);
    const model = new ClaudeIntakeModel({ model: 'claude-opus-5-5', createClient: () => client });

    const result = await model.draft(
      request((_name, input) =>
        (input as { query: string }).query === 'roto'
          ? Promise.reject(new Error('Lookup failed'))
          : Promise.resolve('p-1 | Filtro')
      )
    );

    expect(result.output).toEqual({ complaint: 'Service' });
    expect(result.usage).toEqual({
      model: 'claude-opus-5-5',
      inputTokens: 20,
      outputTokens: 10,
      cacheReadTokens: 6,
    });
    const [first, second] = calls;
    expect(first).toMatchObject({
      model: 'claude-opus-5-5',
      fallbacks: 'default',
      betas: ['server-side-fallback-2026-07-01'],
      thinking: { type: 'adaptive' },
      output_config: { format: { type: 'json_schema', schema: { type: 'object' } } },
      system: [
        { text: 'BASE', cache_control: { type: 'ephemeral' } },
        { text: 'SHOP', cache_control: { type: 'ephemeral' } },
        { text: 'EXAMPLES', cache_control: { type: 'ephemeral' } },
      ],
      tools: [{ name: 'search_parts', strict: true }],
    });
    // The photo Claude cannot read is left out; the text goes after the photos.
    expect(
      (first?.messages as { content: { type: string }[] }[])[0]?.content.map((block) => block.type)
    ).toEqual(['image', 'text']);
    expect((second?.messages as unknown[])[2]).toEqual({
      role: 'user',
      content: [
        { type: 'tool_result', tool_use_id: 'call-1', content: 'p-1 | Filtro' },
        { type: 'tool_result', tool_use_id: 'call-2', content: 'Lookup failed', is_error: true },
      ],
    });
  });

  it('fails the draft when Claude declines or the answer is not JSON', async () => {
    const declined = scriptedClient([{ stop_reason: 'refusal', content: [] }]);
    const garbled = scriptedClient([
      {
        stop_reason: 'end_turn',
        content: [{ type: 'text', text: 'Hola' }] as Anthropic.Beta.BetaContentBlock[],
      },
    ]);

    await expect(
      new ClaudeIntakeModel({ model: 'm', createClient: () => declined.client }).draft(
        request(() => Promise.resolve(''))
      )
    ).rejects.toMatchObject({ code: 'AI_DRAFT_FAILED' });
    await expect(
      new ClaudeIntakeModel({ model: 'm', createClient: () => garbled.client }).draft(
        request(() => Promise.resolve(''))
      )
    ).rejects.toMatchObject({ code: 'AI_DRAFT_FAILED' });
  });
});
