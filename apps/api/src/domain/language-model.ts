import { ASSISTANT_MODEL } from './assistant.js';

/**
 * The language models the platform can run the assistant's text work on (the reception and the
 * dictations, and the history summaries; AI_RECEPTION_MODEL and AI_SUMMARY_MODEL pick them). A
 * closed list: a model joins it once the evals say it answers well enough.
 */

export const LANGUAGE_PROVIDERS = ['claude', 'openai', 'deepseek'] as const;

export type LanguageProvider = (typeof LANGUAGE_PROVIDERS)[number];

export function isLanguageProvider(value: string): value is LanguageProvider {
  return (LANGUAGE_PROVIDERS as readonly string[]).includes(value);
}

/** The provider's name, as the evals print it. */
export const LANGUAGE_PROVIDER_NAMES: Record<LanguageProvider, string> = {
  claude: 'Claude',
  openai: 'OpenAI',
  deepseek: 'DeepSeek',
};

export interface LanguageModel {
  id: string;
  /** Whether it reads the reception's photos; a model that does not gets the text alone. */
  readsImages: boolean;
}

/** The models each provider offers, the default first. */
export const LANGUAGE_MODELS: Record<
  LanguageProvider,
  readonly [LanguageModel, ...LanguageModel[]]
> = {
  claude: [{ id: ASSISTANT_MODEL, readsImages: true }],
  // Luna is the cheap one; Terra thinks harder for a little more.
  openai: [
    { id: 'gpt-5.6-luna', readsImages: true },
    { id: 'gpt-5.6-terra', readsImages: true },
  ],
  // Since V4.1 DeepSeek serves one model, and it reads images; the old ids route to it.
  deepseek: [{ id: 'deepseek-flash', readsImages: true }],
};

/** The model asked for, or the provider's default when it offers no such one. */
export function languageModelOf(provider: LanguageProvider, picked: string | null): LanguageModel {
  const models = LANGUAGE_MODELS[provider];
  return models.find((model) => model.id === picked) ?? models[0];
}

/**
 * Who answered, from the model id the provider gave back ("claude-opus-5-5-…", "gpt-5.6-luna-…",
 * "deepseek-flash"); null for an id none of them uses.
 */
export function providerOfModel(model: string): LanguageProvider | null {
  if (model.startsWith('claude')) {
    return 'claude';
  }
  if (model.startsWith('gpt') || /^o\d/.test(model)) {
    return 'openai';
  }
  return model.startsWith('deepseek') ? 'deepseek' : null;
}
