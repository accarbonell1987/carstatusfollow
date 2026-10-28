import type { LanguageProvider } from './language-model.js';
import type { SpeechProvider } from './speech.js';
import type { TranscriptionProvider } from './transcription.js';

/**
 * The shop's reception assistant: Claude, OpenAI or DeepSeek (domain/language-model.ts) on
 * CarStatus's own accounts (domain/platform-ai.ts), told how the shop works by its owner. The
 * owner only writes those instructions and words; which model does what is the platform's.
 */

/** Claude's model, the default for the reception and the summaries. */
export const ASSISTANT_MODEL = 'claude-opus-5-5';

export const MAX_ASSISTANT_INSTRUCTIONS_LENGTH = 4000;
export const MAX_ASSISTANT_VOCABULARY_LENGTH = 2000;

/** What the owner sees and edits in Configuración → Asistente. */
export interface AssistantSettings {
  instructions: string | null;
  vocabulary: string | null;
  /** Who completes the reception and the dictations. */
  reception: LanguageSettings;
  /** Who summarizes histories and answers questions about them. */
  summary: LanguageSettings;
  transcription: TranscriptionSettings;
  speech: SpeechSettings;
  updatedAt: Date | null;
}

/** Which language model does one of the assistant's text tasks. */
export interface LanguageSettings {
  provider: LanguageProvider;
  model: string;
  /** The platform has that provider's key; without it the task is off. */
  isConfigured: boolean;
  readsImages: boolean;
}

/** Who reads summaries aloud: "browser" is the phone's own voice. */
export interface SpeechSettings {
  provider: SpeechProvider;
  isConfigured: boolean;
}

/** Who turns speech into text: "browser" is the phone's own dictation. */
export interface TranscriptionSettings {
  provider: TranscriptionProvider;
  isConfigured: boolean;
}

/** What the shop keeps: what the owner tells the assistant. */
export interface StoredAssistantSettings {
  instructions: string | null;
  vocabulary: string | null;
  updatedAt: Date;
}

/** What a save changes; a field left out stays as it was. */
export interface AssistantSettingsChanges {
  instructions?: string | null | undefined;
  vocabulary?: string | null | undefined;
}
