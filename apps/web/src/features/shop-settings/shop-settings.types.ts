import type { SettingsSection } from './shop-settings.constants';

import type {
  AssistantSettings,
  AssistantSettingsUpdate,
  LanguageProvider,
  Shop,
  ShopLocation,
  ShopSettings,
  SpeechProvider,
  TranscriptionProvider,
} from '@/types/entities';

/**
 * The form keeps every field as typed; the location is one "lat, lng" box. `name` is shown,
 * not edited: it is the organization's name in Corehub.
 */
export interface ShopFormData {
  name: string;
  slogan: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  location: string;
  currency: string;
  timezone: string;
}

export function toShopFormData(shop: Shop): ShopFormData {
  return {
    name: shop.name,
    slogan: shop.slogan ?? '',
    address: shop.address ?? '',
    phone: shop.phone ?? '',
    email: shop.email ?? '',
    website: shop.website ?? '',
    location: shop.location
      ? `${String(shop.location.latitude)}, ${String(shop.location.longitude)}`
      : '',
    currency: shop.currency,
    timezone: shop.timezone,
  };
}

/**
 * Reads "lat, lng" as Google Maps copies it ("-25.304, -57.631"). Blank means no map;
 * anything else that is not a point on Earth is `undefined`, so the form can flag it.
 */
export function parseLocation(text: string): ShopLocation | null | undefined {
  if (text.trim() === '') {
    return null;
  }
  const parts = text.split(',').map((part) => part.trim());
  if (parts.length !== 2 || parts.some((part) => part === '')) {
    return undefined;
  }
  const [latitude, longitude] = parts.map(Number);
  if (
    latitude === undefined ||
    longitude === undefined ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    return undefined;
  }
  return { latitude, longitude };
}

/** Blank is fine (no email); otherwise it needs a name, an @ and a domain with a dot. */
export function isValidEmail(text: string): boolean {
  const email = text.trim();
  return email === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** The payload for `PUT /shop`, or null while the form cannot be saved. */
export function toShopSettings(formData: ShopFormData): ShopSettings | null {
  const location = parseLocation(formData.location);
  if (location === undefined || !isValidEmail(formData.email)) {
    return null;
  }
  return {
    slogan: formData.slogan,
    address: formData.address,
    phone: formData.phone,
    email: formData.email.trim(),
    website: formData.website,
    location,
    currency: formData.currency,
    timezone: formData.timezone,
  };
}

/** The assistant card. The key field starts empty: the saved key is never shown. */
export interface AssistantFormData {
  apiKey: string;
  instructions: string;
  vocabulary: string;
  transcriptionProvider: TranscriptionProvider;
  /** One OpenAI key for dictation and for the voice, whichever of them uses OpenAI. */
  openAiKey: string;
  /** Only for a shop that already dictates with Deepgram: the menu no longer offers it. */
  deepgramKey: string;
  speechProvider: SpeechProvider;
  speechVoice: string;
  receptionProvider: LanguageProvider;
  /** Blank uses the provider's default. */
  receptionModel: string;
  summaryProvider: LanguageProvider;
  /** Blank uses the provider's default. */
  summaryModel: string;
  deepseekKey: string;
}

export function toAssistantFormData(settings: AssistantSettings): AssistantFormData {
  return {
    apiKey: '',
    instructions: settings.instructions ?? '',
    vocabulary: settings.vocabulary ?? '',
    transcriptionProvider: settings.transcription.provider,
    openAiKey: '',
    deepgramKey: '',
    speechProvider: settings.speech.provider,
    speechVoice: settings.speech.voice ?? '',
    receptionProvider: settings.reception.provider,
    receptionModel: settings.reception.model ?? '',
    summaryProvider: settings.summary.provider,
    summaryModel: settings.summary.model ?? '',
    deepseekKey: '',
  };
}

/** The Claude section: its key (blank keeps the saved one), instructions and words. */
export function toClaudeUpdate(form: AssistantFormData): AssistantSettingsUpdate {
  const apiKey = form.apiKey.trim();
  return {
    ...(apiKey === '' ? {} : { apiKey }),
    instructions: form.instructions.trim() || null,
    vocabulary: form.vocabulary.trim() || null,
  };
}

export function isClaudeFormDirty(form: AssistantFormData, saved: AssistantSettings): boolean {
  return (
    form.apiKey.trim() !== '' ||
    form.instructions.trim() !== (saved.instructions ?? '') ||
    form.vocabulary.trim() !== (saved.vocabulary ?? '')
  );
}

/**
 * The voice section. The OpenAI key typed in goes to dictation and to the voice, whichever
 * uses OpenAI; OpenAI dictation runs the default model. A blank key keeps the saved ones.
 */
export function toVoiceUpdate(form: AssistantFormData): AssistantSettingsUpdate {
  const openAiKey = form.openAiKey.trim();
  const deepgramKey = form.deepgramKey.trim();
  const dictation = form.transcriptionProvider;
  const transcriptionKey =
    dictation === 'openai' ? openAiKey : dictation === 'deepgram' ? deepgramKey : '';
  const isOpenAiVoice = form.speechProvider === 'openai';
  return {
    transcriptionProvider: dictation,
    ...(transcriptionKey === '' ? {} : { transcriptionKey }),
    ...(dictation === 'deepgram' ? {} : { transcriptionModel: null }),
    speechProvider: form.speechProvider,
    ...(isOpenAiVoice && openAiKey !== '' ? { speechKey: openAiKey } : {}),
    speechVoice: isOpenAiVoice ? form.speechVoice.trim() || null : null,
  };
}

export function isVoiceFormDirty(form: AssistantFormData, saved: AssistantSettings): boolean {
  return (
    form.transcriptionProvider !== saved.transcription.provider ||
    form.openAiKey.trim() !== '' ||
    form.deepgramKey.trim() !== '' ||
    form.speechProvider !== saved.speech.provider ||
    (form.speechProvider === 'openai' && form.speechVoice.trim() !== (saved.speech.voice ?? ''))
  );
}

/** Which key the voice section still needs before it can be saved; null when none. */
export function missingVoiceKey(
  form: AssistantFormData,
  saved: AssistantSettings
): 'openai' | 'deepgram' | null {
  const hasOpenAiKey = form.openAiKey.trim() !== '';
  const keepsTranscriptionKey =
    form.transcriptionProvider === saved.transcription.provider && saved.transcription.isConfigured;
  if (form.transcriptionProvider === 'openai' && !hasOpenAiKey && !keepsTranscriptionKey) {
    return 'openai';
  }
  if (
    form.transcriptionProvider === 'deepgram' &&
    form.deepgramKey.trim() === '' &&
    !keepsTranscriptionKey
  ) {
    return 'deepgram';
  }
  // The voice uses its own saved key, a new one, or the OpenAI dictation's.
  const keepsSpeechKey =
    saved.speech.provider === 'openai' &&
    saved.speech.isConfigured &&
    !saved.speech.usesTranscriptionKey;
  if (
    form.speechProvider === 'openai' &&
    !hasOpenAiKey &&
    !keepsSpeechKey &&
    form.transcriptionProvider !== 'openai'
  ) {
    return 'openai';
  }
  return null;
}

/**
 * The models section: who completes the reception and who writes the summaries, each with its
 * model, and DeepSeek's own key (blank keeps the saved one), which the owner can load before
 * any task uses it. OpenAI reuses the voice section's key, so it sends none.
 */
export function toModelsUpdate(form: AssistantFormData): AssistantSettingsUpdate {
  const deepseekKey = form.deepseekKey.trim();
  return {
    receptionProvider: form.receptionProvider,
    receptionModel: form.receptionModel.trim() || null,
    summaryProvider: form.summaryProvider,
    summaryModel: form.summaryModel.trim() || null,
    ...(deepseekKey === '' ? {} : { deepseekKey }),
  };
}

export function isModelsFormDirty(form: AssistantFormData, saved: AssistantSettings): boolean {
  return (
    form.receptionProvider !== saved.reception.provider ||
    form.receptionModel.trim() !== (saved.reception.model ?? '') ||
    form.summaryProvider !== saved.summary.provider ||
    form.summaryModel.trim() !== (saved.summary.model ?? '') ||
    form.deepseekKey.trim() !== ''
  );
}

/** Whether the reception or the summaries go to DeepSeek, which needs its own key. */
export function usesDeepSeek(form: AssistantFormData): boolean {
  return form.receptionProvider === 'deepseek' || form.summaryProvider === 'deepseek';
}

/**
 * Whether a provider still lacks its key; DeepSeek's can be typed in the models section,
 * Claude's and OpenAI's are loaded in their own sections.
 */
export function isLanguageKeyMissing(
  provider: LanguageProvider,
  form: AssistantFormData,
  saved: AssistantSettings
): boolean {
  if (provider === 'claude') {
    return !saved.isConfigured;
  }
  if (provider === 'openai') {
    return savedOpenAiKeyHint(saved) === null;
  }
  return form.deepseekKey.trim() === '' && !saved.deepseek.isConfigured;
}

/** The OpenAI key the shop has saved, for "termina en …"; null when it has none. */
export function savedOpenAiKeyHint(saved: AssistantSettings): string | null {
  if (saved.transcription.provider === 'openai' && saved.transcription.isConfigured) {
    return saved.transcription.keyHint;
  }
  if (saved.speech.provider === 'openai' && saved.speech.isConfigured) {
    return saved.speech.keyHint;
  }
  return null;
}

/**
 * The section a `?section=` link asks for, when the shop has it; otherwise the shop's data,
 * which every plan has. A link to the notices on a plan without the portal lands there too.
 */
export function toSettingsSection(
  requested: string | null,
  available: readonly SettingsSection[]
): SettingsSection {
  return available.find((section) => section === requested) ?? 'profile';
}
