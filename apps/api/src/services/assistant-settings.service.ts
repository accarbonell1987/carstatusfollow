import type {
  AssistantSettings,
  AssistantSettingsChanges,
  LanguageSettings,
  StoredAssistantSettings,
} from '../domain/assistant.js';
import type { LanguageProvider } from '../domain/language-model.js';
import type { PlatformAi, PlatformLanguageModel } from '../domain/platform-ai.js';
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
  AiNotConfiguredError,
  SpeechNotConfiguredError,
  TranscriptionNotConfiguredError,
} from '../errors.js';
import { blankToNull } from '../lib/text.js';
import type { AssistantSettingsRepository } from '../repositories/assistant-settings/index.js';

import type { PlatformTextModels } from './platform-ai-models.service.js';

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

/**
 * What the owner tells the assistant, and the platform's accounts each task runs on. The keys
 * are the server's and never leave the API; the web only learns whether each task is on.
 */
export class AssistantSettingsService {
  constructor(
    private readonly repository: AssistantSettingsRepository,
    private readonly platform: PlatformAi,
    /** Which model does each text task; without it, the server's environment decides. */
    private readonly models: { current: () => Promise<PlatformTextModels> } = {
      current: () => Promise.resolve({ reception: platform.reception, summary: platform.summary }),
    }
  ) {}

  async get(shopId: string): Promise<AssistantSettings> {
    return this.toSettings(await this.repository.find(shopId), await this.models.current());
  }

  async update(shopId: string, changes: AssistantSettingsChanges): Promise<AssistantSettings> {
    const current = await this.repository.find(shopId);
    const saved = await this.repository.save(shopId, {
      instructions:
        changes.instructions === undefined
          ? (current?.instructions ?? null)
          : blankToNull(changes.instructions),
      vocabulary:
        changes.vocabulary === undefined
          ? (current?.vocabulary ?? null)
          : blankToNull(changes.vocabulary),
    });
    return this.toSettings(saved, await this.models.current());
  }

  /** The reception and the dictations, with what the owner tells whichever model answers. */
  async forReception(shopId: string): Promise<ReceptionSettings> {
    const [stored, models] = await Promise.all([
      this.repository.find(shopId),
      this.models.current(),
    ]);
    return {
      ...this.languageAccess(models.reception),
      instructions: stored?.instructions ?? null,
      vocabulary: stored?.vocabulary ?? null,
    };
  }

  /** History summaries and questions. */
  async forSummary(_shopId: string): Promise<LanguageAccess> {
    return this.languageAccess((await this.models.current()).summary);
  }

  /** Throws TRANSCRIPTION_NOT_CONFIGURED while every microphone uses the phone's dictation. */
  async forTranscription(shopId: string): Promise<TranscriptionAccess> {
    const transcription = this.platform.transcription;
    const apiKey = transcription ? this.platform.keys[transcription.provider] : undefined;
    if (!transcription || !apiKey) {
      throw new TranscriptionNotConfiguredError();
    }
    const stored = await this.repository.find(shopId);
    return {
      provider: transcription.provider,
      apiKey,
      model: transcription.model ?? DEFAULT_TRANSCRIPTION_MODELS[transcription.provider],
      vocabulary: stored?.vocabulary ?? null,
    };
  }

  /** Throws SPEECH_NOT_CONFIGURED while summaries are read with the phone's voice. */
  forSpeech(_shopId: string): Promise<SpeechAccess> {
    const apiKey = this.platform.keys.openai;
    if (!apiKey) {
      return Promise.reject(new SpeechNotConfiguredError());
    }
    return Promise.resolve({
      provider: 'openai',
      apiKey,
      model: SPEECH_MODELS.openai,
      voice: DEFAULT_SPEECH_VOICES.openai,
    });
  }

  /** Throws AI_NOT_CONFIGURED when the platform has no key for the task's provider. */
  private languageAccess(model: PlatformLanguageModel): LanguageAccess {
    const apiKey = this.platform.keys[model.provider];
    if (!apiKey) {
      throw new AiNotConfiguredError();
    }
    return {
      provider: model.provider,
      apiKey,
      model: model.id,
      readsImages: model.readsImages,
    };
  }

  private toSettings(
    stored: StoredAssistantSettings | null,
    models: PlatformTextModels
  ): AssistantSettings {
    const transcription = this.platform.transcription;
    const hearing =
      transcription && this.platform.keys[transcription.provider] ? transcription.provider : null;
    const speaks = Boolean(this.platform.keys.openai);
    return {
      instructions: stored?.instructions ?? null,
      vocabulary: stored?.vocabulary ?? null,
      reception: this.languageSettings(models.reception),
      summary: this.languageSettings(models.summary),
      transcription: { provider: hearing ?? 'browser', isConfigured: hearing !== null },
      speech: { provider: speaks ? 'openai' : 'browser', isConfigured: speaks },
      updatedAt: stored?.updatedAt ?? null,
    };
  }

  private languageSettings(model: PlatformLanguageModel): LanguageSettings {
    return {
      provider: model.provider,
      model: model.id,
      isConfigured: Boolean(this.platform.keys[model.provider]),
      readsImages: model.readsImages,
    };
  }
}
