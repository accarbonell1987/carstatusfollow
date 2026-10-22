import type { SummaryModel, SummaryModelRequest, SummaryModelResult } from './summary-model.js';

/** Answers with what the test set, so tests never reach Claude. */
export class FakeSummaryModel implements SummaryModel {
  readonly requests: SummaryModelRequest[] = [];
  answer: unknown = {
    summary: 'Corolla bien cuidado: service al día, el último cambio de aceite fue en marzo.',
    alerts: [],
  };
  /** Thrown instead of answering, to test how failures reach the shop. */
  failure: Error | null = null;

  summarize(request: SummaryModelRequest): Promise<SummaryModelResult> {
    this.requests.push(request);
    if (this.failure) {
      return Promise.reject(this.failure);
    }
    return Promise.resolve({
      output: this.answer,
      usage: { model: 'fake-model', inputTokens: 80, outputTokens: 40, cacheReadTokens: 0 },
    });
  }
}
