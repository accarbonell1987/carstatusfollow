import Anthropic from '@anthropic-ai/sdk';

import {
  CHAT_OUTPUT_SCHEMA,
  readChatAnswer,
  type ChatModel,
  type ChatModelRequest,
  type ChatModelResult,
} from './chat-model.js';
import { CLAUDE_TIMEOUT_MS, runClaudeToolLoop } from './claude-tool-loop.js';

export interface ClaudeChatModelOptions {
  /** Tests pass a client that never leaves the machine. */
  createClient?: ((apiKey: string) => Anthropic) | undefined;
}

/**
 * Answers a question in the shop's chat with Claude: the conversation so far, read-only tools in
 * the same short loop the dictations use, and the answer with its links as structured output.
 */
export class ClaudeChatModel implements ChatModel {
  private readonly createClient: (apiKey: string) => Anthropic;

  constructor(options: ClaudeChatModelOptions = {}) {
    this.createClient =
      options.createClient ??
      ((apiKey) => new Anthropic({ apiKey, timeout: CLAUDE_TIMEOUT_MS, maxRetries: 1 }));
  }

  async chat(request: ChatModelRequest): Promise<ChatModelResult> {
    const { output, usage } = await runClaudeToolLoop(this.createClient(request.apiKey), {
      model: request.model,
      system: [request.system],
      tools: request.tools,
      outputSchema: CHAT_OUTPUT_SCHEMA,
      messages: request.messages.map((turn) => ({ role: turn.role, content: turn.text })),
      runTool: request.runTool,
      failure: request.failure,
    });
    return { ...readChatAnswer(output, request.failure), usage };
  }
}
