import type { IntakeModel, IntakeModelRequest, IntakeModelResult } from './intake-model.js';

export interface FakeToolCall {
  name: string;
  input: unknown;
}

/**
 * Answers with what the test set, after making the tool calls it was told to, so tests drive
 * the draft service end to end without reaching Claude.
 */
export class FakeIntakeModel implements IntakeModel {
  readonly requests: IntakeModelRequest[] = [];
  readonly toolResults: string[] = [];
  answer: unknown = null;
  toolCalls: FakeToolCall[] = [];
  /** Thrown instead of answering, to test how failures reach the shop. */
  failure: Error | null = null;

  async draft(request: IntakeModelRequest): Promise<IntakeModelResult> {
    this.requests.push(request);
    if (this.failure) {
      throw this.failure;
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
