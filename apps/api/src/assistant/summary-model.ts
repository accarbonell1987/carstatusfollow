import type { IntakeUsage } from '../domain/intake-draft.js';

export interface SummaryModelRequest {
  /** The shop's own key: each shop pays for its summaries. */
  apiKey: string;
  /** The same instructions for every shop, so they stay cached. */
  system: string;
  /** The vehicle's history, as text. */
  history: string;
  /** A question about the history, asked after it; without one, the history is summarized. */
  question?: string | undefined;
  /** The JSON schema the answer must follow. */
  outputSchema: Record<string, unknown>;
}

export interface SummaryModelResult {
  /** The answer, parsed but not yet checked against the summary's schema. */
  output: unknown;
  usage: IntakeUsage;
}

/** Whatever summarizes a history or answers about it: Claude in the API, a fake in tests. */
export interface SummaryModel {
  summarize(request: SummaryModelRequest): Promise<SummaryModelResult>;
}
