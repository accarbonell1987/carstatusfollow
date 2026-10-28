import type { LanguageProvider } from './language-model.js';
import type { SpeechProvider } from './speech.js';
import type { TranscriptionProvider } from './transcription.js';

/**
 * The shop's reception assistant: Claude, OpenAI or DeepSeek (domain/language-model.ts), paid for
 * with the shop's own keys, told how the shop works by its owner. The keys never leave the API;
 * the web only learns whether each one is loaded.
 */

/** Claude's model, for the reception and the summaries when the shop gives them to Claude. */
export const ASSISTANT_MODEL = 'claude-opus-5-5';

export const MAX_ASSISTANT_INSTRUCTIONS_LENGTH = 4000;
export const MAX_ASSISTANT_VOCABULARY_LENGTH = 2000;

/** What the owner sees and edits in Configuración → Asistente. */
export interface AssistantSettings {
  isConfigured: boolean;
  /** The key's last characters, so the owner can tell which one is loaded. */
  keyHint: string | null;
  instructions: string | null;
  vocabulary: string | null;
  transcription: TranscriptionSettings;
  speech: SpeechSettings;
  /** Who completes the reception and the dictations. */
  reception: LanguageSettings;
  /** Who summarizes histories and answers questions about them. */
  summary: LanguageSettings;
  /** The shop's DeepSeek account, for whichever task the owner gives it. */
  deepseek: { isConfigured: boolean; keyHint: string | null };
  updatedAt: Date | null;
}

/** Which language model does one of the assistant's text tasks. */
export interface LanguageSettings {
  provider: LanguageProvider;
  /** Null uses the provider's default. */
  model: string | null;
  /** The provider has a key: Claude's, the voice section's OpenAI key, or DeepSeek's. */
  isConfigured: boolean;
}

/** Who reads summaries aloud; the key, like the others, never comes back. */
export interface SpeechSettings {
  provider: SpeechProvider;
  isConfigured: boolean;
  keyHint: string | null;
  /** Null uses the provider's default. */
  voice: string | null;
  /** OpenAI for both: the voice note key also speaks, so the owner pastes it once. */
  usesTranscriptionKey: boolean;
}

/** Who turns voice notes into text; the key, like Claude's, never comes back. */
export interface TranscriptionSettings {
  provider: TranscriptionProvider;
  isConfigured: boolean;
  keyHint: string | null;
  /** Null runs the provider's default. */
  model: string | null;
}

/** As stored: the key sealed, never in clear. */
export interface StoredAssistantSettings {
  encryptedApiKey: string | null;
  apiKeyHint: string | null;
  instructions: string | null;
  vocabulary: string | null;
  transcriptionProvider: TranscriptionProvider;
  encryptedTranscriptionKey: string | null;
  transcriptionKeyHint: string | null;
  transcriptionModel: string | null;
  speechProvider: SpeechProvider;
  encryptedSpeechKey: string | null;
  speechKeyHint: string | null;
  speechVoice: string | null;
  receptionProvider: LanguageProvider;
  receptionModel: string | null;
  summaryProvider: LanguageProvider;
  summaryModel: string | null;
  encryptedDeepseekKey: string | null;
  deepseekKeyHint: string | null;
  updatedAt: Date;
}

/** What a save changes; the key left out stays as it was, and null removes it. */
export interface AssistantSettingsChanges {
  apiKey?: string | null | undefined;
  instructions?: string | null | undefined;
  vocabulary?: string | null | undefined;
  transcriptionProvider?: TranscriptionProvider | undefined;
  /** Left out stays; null removes it. Changing the provider drops the old provider's key. */
  transcriptionKey?: string | null | undefined;
  transcriptionModel?: string | null | undefined;
  speechProvider?: SpeechProvider | undefined;
  /** Left out stays; null removes it. Changing the provider drops the old provider's key. */
  speechKey?: string | null | undefined;
  speechVoice?: string | null | undefined;
  /** Changing the provider drops the old provider's model. */
  receptionProvider?: LanguageProvider | undefined;
  receptionModel?: string | null | undefined;
  /** Changing the provider drops the old provider's model. */
  summaryProvider?: LanguageProvider | undefined;
  summaryModel?: string | null | undefined;
  /** Left out stays; null removes it. */
  deepseekKey?: string | null | undefined;
}

/** "sk-ant-api03-…AbCd": enough to recognize a key, nothing to use it with. */
export function keyHintOf(apiKey: string): string {
  return apiKey.slice(-4);
}
