import type Anthropic from '@anthropic-ai/sdk';

import type { IntakeUsage } from '../domain/intake-draft.js';

import { parseJsonAnswer, toClaudeError } from './claude-errors.js';
import type { ToolDefinition } from './structured-model.js';

/** Plate, history and a few parts, with room to spare; more means the model is lost. */
const MAX_ROUNDS = 6;
// An answer should come back while the person is still waiting for it.
export const CLAUDE_TIMEOUT_MS = 120_000;
const MAX_TOKENS = 16_000;

export interface ClaudeToolLoopRequest {
  model: string;
  /** Each part is cached on its own, so list the ones that change least first. */
  system: readonly string[];
  tools: readonly ToolDefinition[];
  /** The JSON schema the final answer must follow. */
  outputSchema: Record<string, unknown>;
  /** The conversation to start from; the loop adds the tool calls and their results to it. */
  messages: Anthropic.Beta.BetaMessageParam[];
  runTool: (name: string, input: unknown) => Promise<string>;
  failure: (reason: string) => Error;
}

/**
 * Claude's tool loop, shared by every view that asks it for structured output: read-only tools
 * in a short loop, then the answer as JSON in the schema. Server-side fallbacks let another model
 * finish a request the first one declines, instead of failing the view.
 */
export async function runClaudeToolLoop(
  client: Anthropic,
  request: ClaudeToolLoopRequest
): Promise<{ output: unknown; usage: IntakeUsage }> {
  const { messages } = request;
  const usage = {
    model: request.model,
    inputTokens: 0,
    outputTokens: 0,
    cacheReadTokens: 0,
  };

  for (let round = 0; round < MAX_ROUNDS; round += 1) {
    const response = await send(client, request);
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
      throw request.failure('Claude declined the request');
    }
    if (response.stop_reason === 'max_tokens') {
      throw request.failure('the answer was cut short');
    }
    return {
      output: parseJsonAnswer(response.content, () =>
        request.failure('the answer did not follow the schema')
      ),
      usage,
    };
  }
  throw request.failure('too many lookups');
}

async function send(
  client: Anthropic,
  request: ClaudeToolLoopRequest
): Promise<Anthropic.Beta.BetaMessage> {
  try {
    return await client.beta.messages.create({
      model: request.model,
      max_tokens: MAX_TOKENS,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      thinking: { type: 'adaptive' },
      output_config: {
        effort: 'medium',
        format: { type: 'json_schema', schema: request.outputSchema },
      },
      system: request.system.map((text) => ({
        type: 'text' as const,
        text,
        cache_control: { type: 'ephemeral' as const },
      })),
      tools: request.tools.map((tool) => ({ ...tool, strict: true })),
      messages: request.messages,
    });
  } catch (error) {
    throw toClaudeError(error);
  }
}

/** Every call of a turn answered in one message, failures included, so the model can adapt. */
async function runTools(
  content: Anthropic.Beta.BetaContentBlock[],
  request: ClaudeToolLoopRequest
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
