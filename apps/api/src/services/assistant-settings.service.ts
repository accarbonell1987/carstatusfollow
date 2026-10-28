import {
  keyHintOf,
  type AssistantSettings,
  type AssistantSettingsChanges,
  type StoredAssistantSettings,
} from '../domain/assistant.js';
import {
  LANGUAGE_PROVIDER_NAMES,
  languageModelOf,
  type LanguageProvider,
} from '../domain/language-model.js';
import {
  DEFAULT_SPEECH_VOICES,
  SPEECH_MODELS,
  type ServerSpeechProvider,
} from '../domain/speech.js';
import {
  DEFAULT_TRANSCRIPTION_MODELS,
  type ServerTranscriptionProvider,
} from '../domain/transcription.js';
import {
  AiKeyMalformedError,
  AiKeysUnavailableError,
  AiNotConfiguredError,
  AiProviderNotConfiguredError,
  SpeechNotConfiguredError,
  TranscriptionNotConfiguredError,
} from '../errors.js';
import type { SecretBox } from '../lib/secret-box.js';
import { blankToNull } from '../lib/text.js';
import type { AssistantSettingsRepository } from '../repositories/assistant-settings/index.js';

/** Which model does a text task, with the key in clear, only inside the API. */
export interface LanguageAccess {
  provider: LanguageProvider;
  apiKey: string;
  model: string;
  /** A model that cannot read the reception's photos gets the text alone. */
  readsImages: boolean;
}

/** What a reception or a dictation needs: the model, and what the owner tells it. */
export interface ReceptionSettings extends LanguageAccess {
  instructions: string | null;
  vocabulary: string | null;
}

/** What turning a voice note into text needs: the provider, its key and model. */
export interface TranscriptionAccess {
  provider: ServerTranscriptionProvider;
  apiKey: string;
  model: string;
  vocabulary: string | null;
}

/** What reading a summary aloud needs: the provider, its key, model and voice. */
export interface SpeechAccess {
  provider: ServerSpeechProvider;
  apiKey: string;
  model: string;
  voice: string;
}

const EMPTY: Omit<StoredAssistantSettings, 'updatedAt'> = {
  encryptedApiKey: null,
  apiKeyHint: null,
  instructions: null,
  vocabulary: null,
  transcriptionProvider: 'browser',
  encryptedTranscriptionKey: null,
  transcriptionKeyHint: null,
  transcriptionModel: null,
  speechProvider: 'browser',
  encryptedSpeechKey: null,
  speechKeyHint: null,
  speechVoice: null,
  receptionProvider: 'claude',
  receptionModel: null,
  summaryProvider: 'claude',
  summaryModel: null,
  encryptedDeepseekKey: null,
  deepseekKeyHint: null,
};

/**
 * The shop's assistant settings: its Claude key and its voice providers' keys, sealed with the
 * server's secret, and what the owner tells the assistant. Without the secret the server
 * stores no keys at all.
 */
export class AssistantSettingsService {
  constructor(
    private readonly repository: AssistantSettingsRepository,
    private readonly secrets: SecretBox | null
  ) {}

  async get(shopId: string): Promise<AssistantSettings> {
    return toSettings(await this.repository.find(shopId));
  }

  async update(shopId: string, changes: AssistantSettingsChanges): Promise<AssistantSettings> {
    assertKeysWellFormed(changes);
    const current = (await this.repository.find(shopId)) ?? EMPTY;
    const next: Omit<StoredAssistantSettings, 'updatedAt'> = {
      ...pickStored(current),
      instructions:
        changes.instructions === undefined
          ? current.instructions
          : blankToNull(changes.instructions),
      vocabulary:
        changes.vocabulary === undefined ? current.vocabulary : blankToNull(changes.vocabulary),
      transcriptionModel:
        changes.transcriptionModel === undefined
          ? current.transcriptionModel
          : blankToNull(changes.transcriptionModel),
      speechVoice:
        changes.speechVoice === undefined ? current.speechVoice : blankToNull(changes.speechVoice),
      receptionModel:
        changes.receptionModel === undefined
          ? current.receptionModel
          : blankToNull(changes.receptionModel),
      summaryModel:
        changes.summaryModel === undefined
          ? current.summaryModel
          : blankToNull(changes.summaryModel),
    };
    if (changes.apiKey !== undefined) {
      const apiKey = blankToNull(changes.apiKey);
      next.encryptedApiKey = apiKey === null ? null : this.box().seal(apiKey);
      next.apiKeyHint = apiKey === null ? null : keyHintOf(apiKey);
    }
    if (
      changes.transcriptionProvider !== undefined &&
      changes.transcriptionProvider !== current.transcriptionProvider
    ) {
      // One provider's key and model mean nothing to another.
      next.transcriptionProvider = changes.transcriptionProvider;
      next.encryptedTranscriptionKey = null;
      next.transcriptionKeyHint = null;
      if (changes.transcriptionModel === undefined) {
        next.transcriptionModel = null;
      }
    }
    if (changes.transcriptionKey !== undefined) {
      const key =
        next.transcriptionProvider === 'browser' ? null : blankToNull(changes.transcriptionKey);
      next.encryptedTranscriptionKey = key === null ? null : this.box().seal(key);
      next.transcriptionKeyHint = key === null ? null : keyHintOf(key);
    }
    if (changes.speechProvider !== undefined && changes.speechProvider !== current.speechProvider) {
      next.speechProvider = changes.speechProvider;
      next.encryptedSpeechKey = null;
      next.speechKeyHint = null;
      if (changes.speechVoice === undefined) {
        next.speechVoice = null;
      }
    }
    if (changes.speechKey !== undefined) {
      const key = next.speechProvider === 'browser' ? null : blankToNull(changes.speechKey);
      next.encryptedSpeechKey = key === null ? null : this.box().seal(key);
      next.speechKeyHint = key === null ? null : keyHintOf(key);
    }
    if (
      changes.receptionProvider !== undefined &&
      changes.receptionProvider !== current.receptionProvider
    ) {
      // One provider's model means nothing to another.
      next.receptionProvider = changes.receptionProvider;
      if (changes.receptionModel === undefined) {
        next.receptionModel = null;
      }
    }
    if (
      changes.summaryProvider !== undefined &&
      changes.summaryProvider !== current.summaryProvider
    ) {
      // One provider's model means nothing to another.
      next.summaryProvider = changes.summaryProvider;
      if (changes.summaryModel === undefined) {
        next.summaryModel = null;
      }
    }
    if (changes.deepseekKey !== undefined) {
      // An account's key, kept whatever the summaries use, like Claude's.
      const key = blankToNull(changes.deepseekKey);
      next.encryptedDeepseekKey = key === null ? null : this.box().seal(key);
      next.deepseekKeyHint = key === null ? null : keyHintOf(key);
    }
    return toSettings(await this.repository.save(shopId, next));
  }

  /**
   * The reception and the dictations, with the provider the owner picked and the owner's
   * instructions and words, which go to whichever model answers.
   */
  async forReception(shopId: string): Promise<ReceptionSettings> {
    const stored = await this.repository.find(shopId);
    const access = this.languageAccess(
      shopId,
      stored,
      stored?.receptionProvider ?? 'claude',
      stored?.receptionModel ?? null
    );
    return {
      ...access,
      instructions: stored?.instructions ?? null,
      vocabulary: stored?.vocabulary ?? null,
    };
  }

  /** History summaries and questions, with the provider the owner picked for them. */
  async forSummary(shopId: string): Promise<LanguageAccess> {
    const stored = await this.repository.find(shopId);
    return this.languageAccess(
      shopId,
      stored,
      stored?.summaryProvider ?? 'claude',
      stored?.summaryModel ?? null
    );
  }

  /**
   * Throws AI_NOT_CONFIGURED without the Claude key, or AI_PROVIDER_NOT_CONFIGURED without the
   * OpenAI or DeepSeek key, when the task uses that provider.
   */
  private languageAccess(
    shopId: string,
    stored: StoredAssistantSettings | null,
    provider: LanguageProvider,
    picked: string | null
  ): LanguageAccess {
    const notConfigured = () =>
      provider === 'claude'
        ? new AiNotConfiguredError()
        : new AiProviderNotConfiguredError(LANGUAGE_PROVIDER_NAMES[provider]);
    const sealed = stored ? languageKeyOf(stored, provider) : null;
    if (!sealed) {
      throw notConfigured();
    }
    const model = languageModelOf(provider, picked);
    return {
      provider,
      apiKey: this.openKey(shopId, sealed, notConfigured),
      model: model.id,
      readsImages: model.readsImages,
    };
  }

  /** Throws TRANSCRIPTION_NOT_CONFIGURED while the shop dictates with the phone. */
  async forTranscription(shopId: string): Promise<TranscriptionAccess> {
    const stored = await this.repository.find(shopId);
    const provider = stored?.transcriptionProvider ?? 'browser';
    if (!stored?.encryptedTranscriptionKey || provider === 'browser') {
      throw new TranscriptionNotConfiguredError();
    }
    const apiKey = this.openKey(
      shopId,
      stored.encryptedTranscriptionKey,
      () => new TranscriptionNotConfiguredError()
    );
    return {
      provider,
      apiKey,
      model: stored.transcriptionModel ?? DEFAULT_TRANSCRIPTION_MODELS[provider],
      vocabulary: stored.vocabulary,
    };
  }

  /** Throws SPEECH_NOT_CONFIGURED while the shop reads with the phone's voice. */
  async forSpeech(shopId: string): Promise<SpeechAccess> {
    const stored = await this.repository.find(shopId);
    const provider = stored?.speechProvider ?? 'browser';
    const sealed = stored ? speechKeyOf(stored) : null;
    if (!stored || !sealed || provider === 'browser') {
      throw new SpeechNotConfiguredError();
    }
    return {
      provider,
      apiKey: this.openKey(shopId, sealed, () => new SpeechNotConfiguredError()),
      model: SPEECH_MODELS[provider],
      voice: stored.speechVoice ?? DEFAULT_SPEECH_VOICES[provider],
    };
  }

  private openKey(shopId: string, sealed: string, notConfigured: () => Error): string {
    try {
      return this.box().open(sealed);
    } catch (error) {
      if (error instanceof AiKeysUnavailableError) {
        throw error;
      }
      // Sealed with another secret: the owner loads the key again.
      console.error(`A key of shop ${shopId} cannot be opened:`, error);
      throw notConfigured();
    }
  }

  private box(): SecretBox {
    if (!this.secrets) {
      throw new AiKeysUnavailableError();
    }
    return this.secrets;
  }
}

/** What a pasted key can be: printable ASCII, no spaces. Anything else was pasted wrong. */
const KEY_SHAPE = /^[\x21-\x7E]+$/;

/** A key with a stray character only fails later, on its first use: refuse it when it is saved. */
function assertKeysWellFormed(changes: AssistantSettingsChanges): void {
  const keys = {
    apiKey: changes.apiKey,
    transcriptionKey: changes.transcriptionKey,
    speechKey: changes.speechKey,
    deepseekKey: changes.deepseekKey,
  };
  for (const [field, key] of Object.entries(keys)) {
    const trimmed = key?.trim();
    if (trimmed && !KEY_SHAPE.test(trimmed)) {
      throw new AiKeyMalformedError({ field });
    }
  }
}

function pickStored(
  stored: Omit<StoredAssistantSettings, 'updatedAt'> & { updatedAt?: Date }
): Omit<StoredAssistantSettings, 'updatedAt'> {
  const { updatedAt: _updatedAt, ...rest } = stored;
  return rest;
}

/** Its own key, or the voice note key when both are OpenAI: one account, pasted once. */
function speechKeyOf(stored: Omit<StoredAssistantSettings, 'updatedAt'>): string | null {
  if (stored.speechProvider === 'browser') {
    return null;
  }
  if (stored.encryptedSpeechKey) {
    return stored.encryptedSpeechKey;
  }
  return stored.transcriptionProvider === stored.speechProvider
    ? stored.encryptedTranscriptionKey
    : null;
}

/** The voice section's OpenAI key, whichever of dictation and voice holds it. */
function openAiKeyOf(stored: Omit<StoredAssistantSettings, 'updatedAt'>): string | null {
  if (stored.transcriptionProvider === 'openai' && stored.encryptedTranscriptionKey) {
    return stored.encryptedTranscriptionKey;
  }
  return stored.speechProvider === 'openai' ? speechKeyOf(stored) : null;
}

/** OpenAI's key is the voice section's, pasted once; Claude and DeepSeek have their own. */
function languageKeyOf(
  stored: Omit<StoredAssistantSettings, 'updatedAt'>,
  provider: LanguageProvider
): string | null {
  if (provider === 'claude') {
    return stored.encryptedApiKey;
  }
  return provider === 'openai' ? openAiKeyOf(stored) : stored.encryptedDeepseekKey;
}

function toSettings(stored: StoredAssistantSettings | null): AssistantSettings {
  const provider = stored?.transcriptionProvider ?? 'browser';
  const speechProvider = stored?.speechProvider ?? 'browser';
  return {
    isConfigured: Boolean(stored?.encryptedApiKey),
    keyHint: stored?.apiKeyHint ?? null,
    instructions: stored?.instructions ?? null,
    vocabulary: stored?.vocabulary ?? null,
    transcription: {
      provider,
      isConfigured: provider !== 'browser' && Boolean(stored?.encryptedTranscriptionKey),
      keyHint: stored?.transcriptionKeyHint ?? null,
      model: stored?.transcriptionModel ?? null,
    },
    speech: {
      provider: speechProvider,
      isConfigured: stored ? speechKeyOf(stored) !== null : false,
      keyHint: stored?.speechKeyHint ?? null,
      voice: stored?.speechVoice ?? null,
      usesTranscriptionKey:
        speechProvider !== 'browser' &&
        !stored?.encryptedSpeechKey &&
        stored?.transcriptionProvider === speechProvider &&
        Boolean(stored.encryptedTranscriptionKey),
    },
    reception: {
      provider: stored?.receptionProvider ?? 'claude',
      model: stored?.receptionModel ?? null,
      isConfigured: stored ? languageKeyOf(stored, stored.receptionProvider) !== null : false,
    },
    summary: {
      provider: stored?.summaryProvider ?? 'claude',
      model: stored?.summaryModel ?? null,
      isConfigured: stored ? languageKeyOf(stored, stored.summaryProvider) !== null : false,
    },
    deepseek: {
      isConfigured: Boolean(stored?.encryptedDeepseekKey),
      keyHint: stored?.deepseekKeyHint ?? null,
    },
    updatedAt: stored?.updatedAt ?? null,
  };
}
