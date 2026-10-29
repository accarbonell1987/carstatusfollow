import { LANGUAGE_MODELS, type LanguageProvider } from '../domain/language-model.js';
import {
  findLanguageModel,
  type PlatformAi,
  type PlatformLanguageModel,
} from '../domain/platform-ai.js';
import { ValidationError } from '../errors.js';
import type {
  PlatformAiModelChoice,
  PlatformAiModelRepository,
} from '../repositories/platform-ai-models/index.js';

const CACHE_TTL_MS = 60_000;

/** The model that does each text task for every shop right now. */
export interface PlatformTextModels {
  /** The reception and the dictations. */
  reception: PlatformLanguageModel;
  /** History summaries, questions and the chat. */
  summary: PlatformLanguageModel;
}

export type TextTask = keyof PlatformTextModels;

/** A task as Corehub's backoffice shows it: what runs, what was picked and the server default. */
export interface TextTaskModel {
  model: string;
  provider: LanguageProvider;
  readsImages: boolean;
  /** Whether the platform has a key for its provider; without one, the task is off. */
  isAvailable: boolean;
  /** What the backoffice picked; null runs the server's default. */
  chosen: string | null;
  /** AI_RECEPTION_MODEL / AI_SUMMARY_MODEL, or Claude's. */
  serverDefault: string;
}

export interface PlatformAiModelsOverview {
  tasks: Record<TextTask, TextTaskModel>;
  /** Every model the evals cleared, and whether the platform has its provider's key. */
  models: { id: string; provider: LanguageProvider; readsImages: boolean; isAvailable: boolean }[];
}

/**
 * Which model does each text task, as Corehub's backoffice picks it for every shop. The
 * server's environment is the default and the fallback: a pick is only kept when the
 * platform has its provider's key, and clearing it goes back to the environment's.
 */
export class PlatformAiModelService {
  private cached: { models: PlatformTextModels; readAt: number } | null = null;

  constructor(
    private readonly repository: PlatformAiModelRepository,
    private readonly platform: PlatformAi,
    private readonly now: () => number = () => Date.now()
  ) {}

  async current(): Promise<PlatformTextModels> {
    if (this.cached && this.now() - this.cached.readAt < CACHE_TTL_MS) {
      return this.cached.models;
    }
    const models = this.resolve(await this.repository.find());
    this.cached = { models, readAt: this.now() };
    return models;
  }

  async overview(): Promise<PlatformAiModelsOverview> {
    return this.describe(await this.repository.find());
  }

  async choose(choice: PlatformAiModelChoice): Promise<PlatformAiModelsOverview> {
    for (const id of [choice.reception, choice.summary]) {
      if (id === null) {
        continue;
      }
      const model = findLanguageModel(id);
      if (!model) {
        throw new ValidationError(`${id} is not a model the assistant can use`);
      }
      if (!this.platform.keys[model.provider]) {
        throw new ValidationError(`The platform has no key for ${model.provider}`);
      }
    }
    const saved = await this.repository.save(choice);
    this.cached = null;
    return this.describe(saved);
  }

  /** A pick whose model left the list falls back to the server's default. */
  private resolve(choice: PlatformAiModelChoice): PlatformTextModels {
    const pick = (id: string | null, fallback: PlatformLanguageModel) =>
      (id ? findLanguageModel(id) : null) ?? fallback;
    return {
      reception: pick(choice.reception, this.platform.reception),
      summary: pick(choice.summary, this.platform.summary),
    };
  }

  private describe(choice: PlatformAiModelChoice): PlatformAiModelsOverview {
    const models = this.resolve(choice);
    const task = (name: TextTask): TextTaskModel => ({
      model: models[name].id,
      provider: models[name].provider,
      readsImages: models[name].readsImages,
      isAvailable: Boolean(this.platform.keys[models[name].provider]),
      chosen: choice[name],
      serverDefault: this.platform[name].id,
    });
    return {
      tasks: { reception: task('reception'), summary: task('summary') },
      models: (
        Object.entries(LANGUAGE_MODELS) as [LanguageProvider, typeof LANGUAGE_MODELS.claude][]
      ).flatMap(([provider, list]) =>
        list.map((model) => ({
          id: model.id,
          provider,
          readsImages: model.readsImages,
          isAvailable: Boolean(this.platform.keys[provider]),
        }))
      ),
    };
  }
}
