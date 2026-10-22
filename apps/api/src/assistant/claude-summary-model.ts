import Anthropic from '@anthropic-ai/sdk';

import { AiSummaryFailedError } from '../errors.js';

import { parseJsonAnswer, toClaudeError } from './claude-errors.js';
import type { SummaryModel, SummaryModelRequest, SummaryModelResult } from './summary-model.js';

// The person is looking at the vehicle and waiting.
const TIMEOUT_MS = 60_000;
const MAX_TOKENS = 4_000;

export interface ClaudeSummaryModelOptions {
  model: string;
  /** Tests pass a client that never leaves the machine. */
  createClient?: ((apiKey: string) => Anthropic) | undefined;
}

/** Summarizes a history with Claude in one call, answering as structured output. */
export class ClaudeSummaryModel implements SummaryModel {
  private readonly createClient: (apiKey: string) => Anthropic;

  constructor(private readonly options: ClaudeSummaryModelOptions) {
    this.createClient =
      options.createClient ??
      ((apiKey) => new Anthropic({ apiKey, timeout: TIMEOUT_MS, maxRetries: 1 }));
  }

  async summarize(request: SummaryModelRequest): Promise<SummaryModelResult> {
    const failed = (reason: string) => new AiSummaryFailedError(reason);
    let response: Anthropic.Beta.BetaMessage;
    try {
      response = await this.createClient(request.apiKey).beta.messages.create({
        model: this.options.model,
        max_tokens: MAX_TOKENS,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        // Reading one history is light work: a short think is enough.
        thinking: { type: 'adaptive' },
        output_config: {
          effort: 'low',
          format: { type: 'json_schema', schema: request.outputSchema },
        },
        system: [{ type: 'text', text: request.system, cache_control: { type: 'ephemeral' } }],
        messages: [{ role: 'user', content: request.history }],
      });
    } catch (error) {
      throw toClaudeError(error, failed);
    }
    if (response.stop_reason === 'refusal') {
      throw failed('Claude declined the request');
    }
    if (response.stop_reason === 'max_tokens') {
      throw failed('the answer was cut short');
    }
    return {
      output: parseJsonAnswer(response.content, () => failed('the answer was not a summary')),
      usage: {
        model: response.model,
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
        cacheReadTokens: response.usage.cache_read_input_tokens ?? 0,
      },
    };
  }
}
