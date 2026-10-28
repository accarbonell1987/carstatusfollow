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
import type {
  ModelImage,
  StructuredModel,
  StructuredModelRequest,
  StructuredModelResult,
} from './structured-model.js';

/** Plate, history and a few parts, with room to spare; more means the model is lost. */
const MAX_ROUNDS = 6;
// A dictation should come back while the person is still at the counter.
const TIMEOUT_MS = 120_000;
const MAX_TOKENS = 16_000;

const IMAGE_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];

type ChatMessage = Record<string, unknown>;

/**
 * Answers a dictation with any provider that speaks OpenAI's chat completions (OpenAI and
 * DeepSeek today), the way the Claude adapter does: the photos and text in one message,
 * read-only tools in a short loop, and the answer as JSON in the view's schema. The three parts
 * of the instructions go first and in the same order, which is all these providers need to cache
 * them.
 */
export class OpenAiCompatibleStructuredModel implements StructuredModel {
  constructor(private readonly options: OpenAiCompatibleOptions) {}

  async generate(request: StructuredModelRequest): Promise<StructuredModelResult> {
    const { dialect } = this.options;
    const system = [request.system.base, request.system.shop, request.system.examples]
      .filter(Boolean)
      .join('\n\n');
    const messages: ChatMessage[] = [
      { role: 'system', content: systemWithSchema(dialect, system, request.outputSchema) },
      {
        role: 'user',
        content: [
          ...request.message.images.flatMap(toImagePart),
          { type: 'text', text: request.message.text },
        ],
      },
    ];
    const usage = { model: request.model, inputTokens: 0, outputTokens: 0, cacheReadTokens: 0 };

    for (let round = 0; round < MAX_ROUNDS; round += 1) {
      const { completion, choice } = await sendChatCompletion(
        this.options,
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
}

/** The web only sends JPEG, PNG or WebP; anything else is left out rather than failing. */
function toImagePart(image: ModelImage) {
  if (!IMAGE_TYPES.includes(image.contentType)) {
    return [];
  }
  const data = Buffer.from(image.data).toString('base64');
  return [{ type: 'image_url', image_url: { url: `data:${image.contentType};base64,${data}` } }];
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
  request: StructuredModelRequest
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
