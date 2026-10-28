import {
  CHAT_OUTPUT_SCHEMA,
  readChatAnswer,
  type ChatModel,
  type ChatModelRequest,
  type ChatModelResult,
} from './chat-model.js';
import type { OpenAiCompatibleOptions } from './openai-compatible-chat.js';
import { runOpenAiToolLoop } from './openai-compatible-tool-loop.js';

/**
 * Answers a question in the shop's chat with any provider that speaks OpenAI's chat completions
 * (OpenAI and DeepSeek today), the way the Claude adapter does: the conversation so far,
 * read-only tools in a short loop, and the answer with its links as JSON in the chat's schema.
 */
export class OpenAiCompatibleChatModel implements ChatModel {
  constructor(private readonly options: OpenAiCompatibleOptions) {}

  async chat(request: ChatModelRequest): Promise<ChatModelResult> {
    const { output, usage } = await runOpenAiToolLoop(this.options, {
      apiKey: request.apiKey,
      model: request.model,
      system: request.system,
      tools: request.tools,
      outputSchema: CHAT_OUTPUT_SCHEMA,
      messages: request.messages.map((turn) => ({ role: turn.role, content: turn.text })),
      runTool: request.runTool,
      failure: request.failure,
    });
    return { ...readChatAnswer(output, request.failure), usage };
  }
}
