import type {
  StructuredModel,
  StructuredModelRequest,
  StructuredModelResult,
} from './structured-model.js';

export interface FakeToolCall {
  name: string;
  input: unknown;
}

/**
 * Answers with what the test set, after making the tool calls it was told to, so tests drive
 * a view's service end to end without reaching Claude.
 */
export class FakeStructuredModel implements StructuredModel {
  readonly requests: StructuredModelRequest[] = [];
  readonly toolResults: string[] = [];
  answer: unknown = null;
  toolCalls: FakeToolCall[] = [];
  /** Thrown instead of answering, to test how failures reach the shop. */
  failure: Error | null = null;
  /** Fails the way Claude does when it cannot answer, through the caller's own `failure`. */
  unusableAnswer: string | null = null;

  async generate(request: StructuredModelRequest): Promise<StructuredModelResult> {
    this.requests.push(request);
    if (this.failure) {
      throw this.failure;
    }
    if (this.unusableAnswer !== null) {
      throw request.failure(this.unusableAnswer);
    }
    for (const call of this.toolCalls) {
      this.toolResults.push(await request.runTool(call.name, call.input));
    }
    return {
      output: this.answer,
      usage: { model: 'fake-model', inputTokens: 100, outputTokens: 50, cacheReadTokens: 0 },
    };
  }
}
