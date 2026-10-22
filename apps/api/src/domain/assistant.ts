import type { TranscriptionProvider } from './transcription.js';

/**
 * The shop's reception assistant: Claude, paid for with the shop's own key, told how the shop
 * works by its owner. The key never leaves the API; the web only learns whether one is loaded.
 */

/** The model every reception runs on. */
export const ASSISTANT_MODEL = 'claude-opus-5-5';

export const MAX_ASSISTANT_INSTRUCTIONS_LENGTH = 4000;
export const MAX_ASSISTANT_VOCABULARY_LENGTH = 2000;

/** What the owner sees and edits in Taller → Asistente. */
export interface AssistantSettings {
  isConfigured: boolean;
  /** The key's last characters, so the owner can tell which one is loaded. */
  keyHint: string | null;
  instructions: string | null;
  vocabulary: string | null;
  transcription: TranscriptionSettings;
  updatedAt: Date | null;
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
}

/** "sk-ant-api03-…AbCd": enough to recognize a key, nothing to use it with. */
export function keyHintOf(apiKey: string): string {
  return apiKey.slice(-4);
}
