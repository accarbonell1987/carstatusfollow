import { z } from 'zod';

import type { IntakeUsage } from '../domain/intake-draft.js';
import { AiProviderKeyRejectedError } from '../errors.js';
import { sendProviderRequest, type Fetch } from '../lib/provider-request.js';

/**
 * What every adapter for OpenAI's chat completions shares: sending with the shop's key, reading
 * the answer, its stops and its usage the same way for OpenAI and DeepSeek.
 */

/**
 * How a provider that speaks OpenAI's chat completions differs from OpenAI itself. OpenAI follows
 * a JSON schema and caps the answer with `max_completion_tokens`; DeepSeek only promises JSON, so
 * the schema goes in the instructions, takes `max_tokens`, and has no "medium" effort.
 */
export type ChatCompletionsDialect = 'openai' | 'deepseek';

export interface OpenAiCompatibleOptions {
  /** The provider's name, for the logs and the errors the shop sees. */
  provider: string;
  baseUrl: string;
  dialect: ChatCompletionsDialect;
  /** Tests pass one that never leaves the machine. */
  fetchFn?: Fetch | undefined;
}

export type ReasoningEffort = 'low' | 'medium';

const ToolCallSchema = z.object({
  id: z.string(),
  type: z.literal('function'),
  function: z.object({ name: z.string(), arguments: z.string() }),
});

export type ChatToolCall = z.infer<typeof ToolCallSchema>;

const CompletionSchema = z.object({
  model: z.string(),
  choices: z
    .array(
      z.object({
        finish_reason: z.string().nullable(),
        message: z.object({
          content: z.string().nullable(),
          refusal: z.string().nullish(),
          // DeepSeek's thinking, which it needs back between tool calls of the same answer.
          reasoning_content: z.string().nullish(),
          tool_calls: z.array(ToolCallSchema).nullish(),
        }),
      })
    )
    .min(1),
  usage: z
    .object({
      prompt_tokens: z.number(),
      completion_tokens: z.number(),
      // OpenAI reports cache hits here; DeepSeek here and in its own field.
      prompt_tokens_details: z.object({ cached_tokens: z.number().optional() }).nullish(),
      prompt_cache_hit_tokens: z.number().optional(),
    })
    .optional(),
});

export type ChatCompletion = z.infer<typeof CompletionSchema>;
export type ChatChoice = ChatCompletion['choices'][number];

/**
 * Sends one request and reads the first choice. A key without access or credit is the shop's to
 * fix; anything else fails the caller's view with `failed`.
 */
export async function sendChatCompletion(
  options: OpenAiCompatibleOptions,
  apiKey: string,
  body: Record<string, unknown>,
  failed: (reason: string) => Error,
  timeoutMs?: number
): Promise<{ completion: ChatCompletion; choice: ChatChoice }> {
  const { provider, baseUrl } = options;
  const response = await sendProviderRequest(
    options.fetchFn ?? fetch,
    provider,
    `${baseUrl}/chat/completions`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    // 402 is DeepSeek without balance; insufficient_quota is OpenAI's.
    (status, text) =>
      status === 401 || status === 402 || status === 403 || text.includes('insufficient_quota'),
    { rejected: () => new AiProviderKeyRejectedError(provider), failed },
    timeoutMs
  );
  const parsed = CompletionSchema.safeParse(await response.json().catch(() => null));
  const choice = parsed.data?.choices[0];
  if (!parsed.success || !choice) {
    console.error(`${provider} answered in an unknown shape:`, parsed.error?.issues);
    throw failed(`${provider} answered in an unknown shape`);
  }
  if (choice.message.refusal || choice.finish_reason === 'content_filter') {
    throw failed(`${provider} declined the request`);
  }
  if (choice.finish_reason === 'length') {
    throw failed('the answer was cut short');
  }
  return { completion: parsed.data, choice };
}

/** The request fields that ask for an answer in the schema, as each dialect can. */
export function structuredOutputFields(
  dialect: ChatCompletionsDialect,
  schema: Record<string, unknown>,
  maxTokens: number,
  effort: ReasoningEffort
): Record<string, unknown> {
  if (dialect === 'openai') {
    return {
      max_completion_tokens: maxTokens,
      reasoning_effort: effort,
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'answer', strict: true, schema },
      },
    };
  }
  return {
    max_tokens: maxTokens,
    reasoning_effort: effort === 'medium' ? 'high' : effort,
    response_format: { type: 'json_object' },
  };
}

/** DeepSeek reads the schema from the instructions, after them so they stay cached. */
export function systemWithSchema(
  dialect: ChatCompletionsDialect,
  system: string,
  schema: Record<string, unknown>
): string {
  return dialect === 'openai'
    ? system
    : `${system}\n\nAnswer only with a JSON object that follows this JSON schema:\n${JSON.stringify(schema)}`;
}

/** The answer as JSON; DeepSeek can answer empty in JSON mode, which fails too. */
export function parseJsonAnswer(choice: ChatChoice, failed: () => Error): unknown {
  try {
    return JSON.parse(choice.message.content ?? '');
  } catch {
    throw failed();
  }
}

/** Counted like Claude's: input without the cached part, which is billed apart. */
export function usageOf(completion: ChatCompletion): IntakeUsage {
  const usage = completion.usage;
  const cached = usage?.prompt_tokens_details?.cached_tokens ?? usage?.prompt_cache_hit_tokens ?? 0;
  return {
    model: completion.model,
    inputTokens: Math.max((usage?.prompt_tokens ?? 0) - cached, 0),
    outputTokens: usage?.completion_tokens ?? 0,
    cacheReadTokens: cached,
  };
}
