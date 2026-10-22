import Anthropic from '@anthropic-ai/sdk';

import { AiDraftFailedError } from '../errors.js';

import { parseJsonAnswer, toClaudeError } from './claude-errors.js';
import type { IntakeModel, IntakeModelRequest, IntakeModelResult } from './intake-model.js';

/** Plate, history and a few parts, with room to spare; more means the model is lost. */
const MAX_ROUNDS = 6;
// A reception should come back while the person is still at the counter.
const TIMEOUT_MS = 120_000;
const MAX_TOKENS = 16_000;

type ImageMediaType = 'image/jpeg' | 'image/png' | 'image/webp';
const IMAGE_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];

export interface ClaudeIntakeModelOptions {
  model: string;
  /** Tests pass a client that never leaves the machine. */
  createClient?: ((apiKey: string) => Anthropic) | undefined;
}

/**
 * Prepares a draft with Claude: the photos and text in one message, read-only tools in a short
 * loop, and the answer as structured output. Server-side fallbacks let another model finish a
 * request the first one declines, instead of failing the reception.
 */
export class ClaudeIntakeModel implements IntakeModel {
  private readonly createClient: (apiKey: string) => Anthropic;

  constructor(private readonly options: ClaudeIntakeModelOptions) {
    this.createClient =
      options.createClient ??
      ((apiKey) => new Anthropic({ apiKey, timeout: TIMEOUT_MS, maxRetries: 1 }));
  }

  async draft(request: IntakeModelRequest): Promise<IntakeModelResult> {
    const client = this.createClient(request.apiKey);
    const messages: Anthropic.Beta.BetaMessageParam[] = [
      {
        role: 'user',
        content: [...request.message.images.flatMap(toImageBlock), textBlock(request.message.text)],
      },
    ];
    const usage = {
      model: this.options.model,
      inputTokens: 0,
      outputTokens: 0,
      cacheReadTokens: 0,
    };

    for (let round = 0; round < MAX_ROUNDS; round += 1) {
      const response = await this.send(client, request, messages);
      usage.model = response.model;
      usage.inputTokens += response.usage.input_tokens;
      usage.outputTokens += response.usage.output_tokens;
      usage.cacheReadTokens += response.usage.cache_read_input_tokens ?? 0;

      if (response.stop_reason === 'tool_use') {
        messages.push({ role: 'assistant', content: response.content });
        messages.push({ role: 'user', content: await runTools(response.content, request) });
        continue;
      }
      if (response.stop_reason === 'refusal') {
        throw new AiDraftFailedError('Claude declined the request');
      }
      if (response.stop_reason === 'max_tokens') {
        throw new AiDraftFailedError('the answer was cut short');
      }
      return {
        output: parseJsonAnswer(
          response.content,
          () => new AiDraftFailedError('the answer was not a draft')
        ),
        usage,
      };
    }
    throw new AiDraftFailedError('too many lookups');
  }

  private async send(
    client: Anthropic,
    request: IntakeModelRequest,
    messages: Anthropic.Beta.BetaMessageParam[]
  ): Promise<Anthropic.Beta.BetaMessage> {
    try {
      return await client.beta.messages.create({
        model: this.options.model,
        max_tokens: MAX_TOKENS,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        thinking: { type: 'adaptive' },
        output_config: {
          effort: 'medium',
          format: { type: 'json_schema', schema: request.outputSchema },
        },
        system: [
          { type: 'text', text: request.system.base, cache_control: { type: 'ephemeral' } },
          { type: 'text', text: request.system.shop, cache_control: { type: 'ephemeral' } },
          ...(request.system.examples
            ? [
                {
                  type: 'text' as const,
                  text: request.system.examples,
                  cache_control: { type: 'ephemeral' as const },
                },
              ]
            : []),
        ],
        tools: request.tools.map((tool) => ({ ...tool, strict: true })),
        messages,
      });
    } catch (error) {
      throw toClaudeError(error, (reason) => new AiDraftFailedError(reason));
    }
  }
}

function textBlock(text: string): Anthropic.Beta.BetaTextBlockParam {
  return { type: 'text', text };
}

/** The web only sends JPEG, PNG or WebP; anything else is left out rather than failing. */
function toImageBlock(image: IntakeModelRequest['message']['images'][number]) {
  if (!IMAGE_TYPES.includes(image.contentType)) {
    return [];
  }
  return [
    {
      type: 'image' as const,
      source: {
        type: 'base64' as const,
        media_type: image.contentType as ImageMediaType,
        data: Buffer.from(image.data).toString('base64'),
      },
    },
  ];
}

/** Every call of a turn answered in one message, failures included, so the model can adapt. */
async function runTools(
  content: Anthropic.Beta.BetaContentBlock[],
  request: IntakeModelRequest
): Promise<Anthropic.Beta.BetaToolResultBlockParam[]> {
  const calls = content.filter(
    (block): block is Anthropic.Beta.BetaToolUseBlock => block.type === 'tool_use'
  );
  return Promise.all(
    calls.map(async (call) => {
      try {
        return {
          type: 'tool_result' as const,
          tool_use_id: call.id,
          content: await request.runTool(call.name, call.input),
        };
      } catch (error) {
        return {
          type: 'tool_result' as const,
          tool_use_id: call.id,
          content: error instanceof Error ? error.message : 'The lookup failed',
          is_error: true,
        };
      }
    })
  );
}
