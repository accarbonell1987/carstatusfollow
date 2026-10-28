import { LANGUAGE_MODELS, type LanguageModel, type LanguageProvider } from './language-model.js';
import type { ServerTranscriptionProvider } from './transcription.js';

/**
 * The assistant runs on CarStatus's own accounts: the plan pays for it, so shops load no keys
 * and pick no models. The server's environment says which accounts there are and which model
 * does each task; a task whose provider has no key is off for every shop.
 */

/** Every account the assistant can use: the language providers plus Deepgram, which only hears. */
export type PlatformAiProvider = LanguageProvider | 'deepgram';

export interface PlatformAi {
  keys: Partial<Record<PlatformAiProvider, string>>;
  /** The reception and the dictations. */
  reception: PlatformLanguageModel;
  /** History summaries and questions. */
  summary: PlatformLanguageModel;
  /** Null: every microphone uses the phone's own dictation. */
  transcription: { provider: ServerTranscriptionProvider; model: string | null } | null;
}

export interface PlatformLanguageModel extends LanguageModel {
  provider: LanguageProvider;
}

/** The model with this id among the ones the evals cleared, or null for an id none uses. */
export function findLanguageModel(id: string): PlatformLanguageModel | null {
  for (const [provider, models] of Object.entries(LANGUAGE_MODELS) as [
    LanguageProvider,
    readonly LanguageModel[],
  ][]) {
    const model = models.find((candidate) => candidate.id === id);
    if (model) {
      return { ...model, provider };
    }
  }
  return null;
}

/** Claude's model, the default for every text task until the evals pick a cheaper one. */
export const DEFAULT_LANGUAGE_MODEL: PlatformLanguageModel = {
  ...LANGUAGE_MODELS.claude[0],
  provider: 'claude',
};
