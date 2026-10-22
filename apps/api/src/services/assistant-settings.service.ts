import {
  keyHintOf,
  type AssistantSettings,
  type AssistantSettingsChanges,
  type StoredAssistantSettings,
} from '../domain/assistant.js';
import { AiKeysUnavailableError, AiNotConfiguredError } from '../errors.js';
import type { SecretBox } from '../lib/secret-box.js';
import { blankToNull } from '../lib/text.js';
import type { AssistantSettingsRepository } from '../repositories/assistant-settings/index.js';

/** What a reception needs from the settings: the key in clear, only inside the API. */
export interface ReceptionSettings {
  apiKey: string;
  instructions: string | null;
  vocabulary: string | null;
}

const EMPTY: Omit<StoredAssistantSettings, 'updatedAt'> = {
  encryptedApiKey: null,
  apiKeyHint: null,
  instructions: null,
  vocabulary: null,
};

/**
 * The shop's assistant settings: its Claude key, sealed with the server's secret, and what the
 * owner tells the assistant. Without the secret the server stores no keys at all.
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
    const next = {
      encryptedApiKey: current.encryptedApiKey,
      apiKeyHint: current.apiKeyHint,
      instructions:
        changes.instructions === undefined
          ? current.instructions
          : blankToNull(changes.instructions),
      vocabulary:
        changes.vocabulary === undefined ? current.vocabulary : blankToNull(changes.vocabulary),
    };
    if (changes.apiKey !== undefined) {
      const apiKey = blankToNull(changes.apiKey);
      next.encryptedApiKey = apiKey === null ? null : this.box().seal(apiKey);
      next.apiKeyHint = apiKey === null ? null : keyHintOf(apiKey);
    }
    return toSettings(await this.repository.save(shopId, next));
  }

  /** Throws AI_NOT_CONFIGURED until the owner loads a key the server can open. */
  async forReception(shopId: string): Promise<ReceptionSettings> {
    const stored = await this.repository.find(shopId);
    if (!stored?.encryptedApiKey) {
      throw new AiNotConfiguredError();
    }
    let apiKey: string;
    try {
      apiKey = this.box().open(stored.encryptedApiKey);
    } catch (error) {
      if (error instanceof AiKeysUnavailableError) {
        throw error;
      }
      // Sealed with another secret: the owner loads the key again.
      console.error(`The assistant key of shop ${shopId} cannot be opened:`, error);
      throw new AiNotConfiguredError();
    }
    return { apiKey, instructions: stored.instructions, vocabulary: stored.vocabulary };
  }

  private box(): SecretBox {
    if (!this.secrets) {
      throw new AiKeysUnavailableError();
    }
    return this.secrets;
  }
}

function toSettings(stored: StoredAssistantSettings | null): AssistantSettings {
  return {
    isConfigured: Boolean(stored?.encryptedApiKey),
    keyHint: stored?.apiKeyHint ?? null,
    instructions: stored?.instructions ?? null,
    vocabulary: stored?.vocabulary ?? null,
    updatedAt: stored?.updatedAt ?? null,
  };
}
