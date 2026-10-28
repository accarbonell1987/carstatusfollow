import type { IntakeUsage } from '../domain/intake-draft.js';
import type { LanguageProvider } from '../domain/language-model.js';

export interface SummaryModelRequest {
  /** The shop's own key: each shop pays for its summaries. */
  apiKey: string;
  /** One of the provider's models in domain/language-model.ts. */
  model: string;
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

/**
 * Whatever summarizes a history or answers about it: Claude, OpenAI or DeepSeek in the API, a
 * fake in tests. Each adapter turns its provider's answers, stops and errors into the same
 * result and the same errors, so the summary service never knows who answered.
 */
export interface SummaryModel {
  summarize(request: SummaryModelRequest): Promise<SummaryModelResult>;
}

/** One adapter per provider the shop can pick. */
export type SummaryModels = Record<LanguageProvider, SummaryModel>;
