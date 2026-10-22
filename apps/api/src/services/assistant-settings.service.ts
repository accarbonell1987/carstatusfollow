import {
  keyHintOf,
  type AssistantSettings,
  type AssistantSettingsChanges,
  type StoredAssistantSettings,
} from '../domain/assistant.js';
import {
  DEFAULT_TRANSCRIPTION_MODELS,
  type ServerTranscriptionProvider,
} from '../domain/transcription.js';
import {
  AiKeysUnavailableError,
  AiNotConfiguredError,
  TranscriptionNotConfiguredError,
} from '../errors.js';
import type { SecretBox } from '../lib/secret-box.js';
import { blankToNull } from '../lib/text.js';
import type { AssistantSettingsRepository } from '../repositories/assistant-settings/index.js';

/** What a reception needs from the settings: the key in clear, only inside the API. */
export interface ReceptionSettings {
  apiKey: string;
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

const EMPTY: Omit<StoredAssistantSettings, 'updatedAt'> = {
  encryptedApiKey: null,
  apiKeyHint: null,
  instructions: null,
  vocabulary: null,
  transcriptionProvider: 'browser',
  encryptedTranscriptionKey: null,
  transcriptionKeyHint: null,
  transcriptionModel: null,
};

/**
 * The shop's assistant settings: its Claude key and its transcription provider's key, sealed
 * with the server's secret, and what the owner tells the assistant. Without the secret the
 * server stores no keys at all.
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
    return toSettings(await this.repository.save(shopId, next));
  }

  /** Throws AI_NOT_CONFIGURED until the owner loads a key the server can open. */
  async forReception(shopId: string): Promise<ReceptionSettings> {
    const stored = await this.repository.find(shopId);
    if (!stored?.encryptedApiKey) {
      throw new AiNotConfiguredError();
    }
    const apiKey = this.openKey(shopId, stored.encryptedApiKey, () => new AiNotConfiguredError());
    return { apiKey, instructions: stored.instructions, vocabulary: stored.vocabulary };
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

function pickStored(
  stored: Omit<StoredAssistantSettings, 'updatedAt'> & { updatedAt?: Date }
): Omit<StoredAssistantSettings, 'updatedAt'> {
  const { updatedAt: _updatedAt, ...rest } = stored;
  return rest;
}

function toSettings(stored: StoredAssistantSettings | null): AssistantSettings {
  const provider = stored?.transcriptionProvider ?? 'browser';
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
    updatedAt: stored?.updatedAt ?? null,
  };
}
