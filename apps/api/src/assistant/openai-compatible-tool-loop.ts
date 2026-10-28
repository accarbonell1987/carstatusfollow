import type { IntakeUsage } from '../domain/intake-draft.js';

import {
  parseJsonAnswer,
  sendChatCompletion,
  structuredOutputFields,
  systemWithSchema,
  usageOf,
  type ChatChoice,
  type ChatToolCall,
  type OpenAiCompatibleOptions,
} from './openai-compatible-chat.js';
import type { ToolDefinition } from './structured-model.js';

/** Plate, history and a few parts, with room to spare; more means the model is lost. */
const MAX_ROUNDS = 6;
// An answer should come back while the person is still waiting for it.
const TIMEOUT_MS = 120_000;
const MAX_TOKENS = 16_000;

export type ChatMessage = Record<string, unknown>;

export interface OpenAiToolLoopRequest {
  apiKey: string;
  model: string;
  system: string;
  tools: readonly ToolDefinition[];
  /** The JSON schema the final answer must follow. */
  outputSchema: Record<string, unknown>;
  /** The conversation after the system message; the loop adds the tool calls to it. */
  messages: ChatMessage[];
  runTool: (name: string, input: unknown) => Promise<string>;
  failure: (reason: string) => Error;
}

/**
 * The tool loop for any provider that speaks OpenAI's chat completions (OpenAI and DeepSeek
 * today), shared by every view that asks for structured output: read-only tools in a short loop,
 * then the answer as JSON in the schema.
 */
export async function runOpenAiToolLoop(
  options: OpenAiCompatibleOptions,
  request: OpenAiToolLoopRequest
): Promise<{ output: unknown; usage: IntakeUsage }> {
  const { dialect } = options;
  const messages: ChatMessage[] = [
    { role: 'system', content: systemWithSchema(dialect, request.system, request.outputSchema) },
    ...request.messages,
  ];
  const usage = { model: request.model, inputTokens: 0, outputTokens: 0, cacheReadTokens: 0 };

  for (let round = 0; round < MAX_ROUNDS; round += 1) {
    const { completion, choice } = await sendChatCompletion(
      options,
      request.apiKey,
      {
        model: request.model,
        ...structuredOutputFields(dialect, request.outputSchema, MAX_TOKENS, 'medium'),
        tools: request.tools.map((tool) => ({
          type: 'function',
          function: {
            name: tool.name,
            description: tool.description,
            parameters: tool.input_schema,
            // DeepSeek takes no strict tools; the tool's own checks catch a bad lookup.
            ...(dialect === 'openai' ? { strict: true } : {}),
          },
        })),
        messages,
      },
      request.failure,
      TIMEOUT_MS
    );
    const turn = usageOf(completion);
    usage.model = turn.model;
    usage.inputTokens += turn.inputTokens;
    usage.outputTokens += turn.outputTokens;
    usage.cacheReadTokens += turn.cacheReadTokens;

    const calls = choice.message.tool_calls ?? [];
    if (calls.length > 0) {
      messages.push(assistantTurn(choice));
      messages.push(...(await runTools(calls, request)));
      continue;
    }
    return {
      output: parseJsonAnswer(choice, () =>
        request.failure('the answer did not follow the schema')
      ),
      usage,
    };
  }
  throw request.failure('too many lookups');
}

/** The model's own turn, as it must come back; DeepSeek needs its thinking between calls. */
function assistantTurn(choice: ChatChoice): ChatMessage {
  const { content, tool_calls: toolCalls, reasoning_content: reasoning } = choice.message;
  return {
    role: 'assistant',
    content,
    tool_calls: toolCalls,
    ...(reasoning ? { reasoning_content: reasoning } : {}),
  };
}

/** Every call of a turn answered, failures included, so the model can adapt. */
function runTools(
  calls: readonly ChatToolCall[],
  request: OpenAiToolLoopRequest
): Promise<ChatMessage[]> {
  return Promise.all(
    calls.map(async (call) => {
      let content: string;
      try {
        content = await request.runTool(call.function.name, JSON.parse(call.function.arguments));
      } catch (error) {
        content = `Error: ${error instanceof Error ? error.message : 'The lookup failed'}`;
      }
      return { role: 'tool', tool_call_id: call.id, content };
    })
  );
}
