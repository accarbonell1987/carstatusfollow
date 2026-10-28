import type { ChatLink, ChatModel, ChatModelRequest, ChatModelResult } from './chat-model.js';
import type { FakeToolCall } from './fake-structured-model.js';

/** One scripted answer, given after the tool calls it lists were made. */
export interface FakeChatTurn {
  answer: string;
  links?: ChatLink[];
  toolCalls?: FakeToolCall[];
}

/**
 * Answers with what the test scripted, one turn per `chat` call (the last one repeats), after
 * making the tool calls it was told to, so tests drive the chat service end to end.
 */
export class FakeChatModel implements ChatModel {
  readonly requests: ChatModelRequest[] = [];
  readonly toolResults: string[] = [];
  turns: FakeChatTurn[] = [{ answer: 'Listo.' }];
  /** Thrown instead of answering, to test how failures reach the person. */
  failure: Error | null = null;
  /** Fails the way an adapter does when it cannot answer, through the caller's own `failure`. */
  unusableAnswer: string | null = null;

  async chat(request: ChatModelRequest): Promise<ChatModelResult> {
    const index = this.requests.length;
    this.requests.push(request);
    if (this.failure) {
      throw this.failure;
    }
    if (this.unusableAnswer !== null) {
      throw request.failure(this.unusableAnswer);
    }
    const turn = this.turns[Math.min(index, this.turns.length - 1)];
    if (!turn) {
      throw new Error('FakeChatModel has no scripted turns');
    }
    for (const call of turn.toolCalls ?? []) {
      this.toolResults.push(await request.runTool(call.name, call.input));
    }
    return {
      answer: turn.answer,
      links: turn.links ?? [],
      usage: { model: 'fake-model', inputTokens: 100, outputTokens: 50, cacheReadTokens: 0 },
    };
  }
}
