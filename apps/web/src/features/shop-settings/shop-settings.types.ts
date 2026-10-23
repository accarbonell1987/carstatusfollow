import type { SettingsSection } from './shop-settings.constants';

import type {
  AssistantSettings,
  AssistantSettingsUpdate,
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
  transcriptionKey: string;
  transcriptionModel: string;
  speechProvider: SpeechProvider;
  speechKey: string;
  speechVoice: string;
}

export function toAssistantFormData(settings: AssistantSettings): AssistantFormData {
  return {
    apiKey: '',
    instructions: settings.instructions ?? '',
    vocabulary: settings.vocabulary ?? '',
    transcriptionProvider: settings.transcription.provider,
    transcriptionKey: '',
    transcriptionModel: settings.transcription.model ?? '',
    speechProvider: settings.speech.provider,
    speechKey: '',
    speechVoice: settings.speech.voice ?? '',
  };
}

/** Blank key fields keep the saved keys; removing the Claude key is its own button. */
export function toAssistantUpdate(form: AssistantFormData): AssistantSettingsUpdate {
  const apiKey = form.apiKey.trim();
  const transcriptionKey = form.transcriptionKey.trim();
  const isBrowser = form.transcriptionProvider === 'browser';
  const speechKey = form.speechKey.trim();
  const isBrowserVoice = form.speechProvider === 'browser';
  return {
    ...(apiKey === '' ? {} : { apiKey }),
    instructions: form.instructions.trim() || null,
    vocabulary: form.vocabulary.trim() || null,
    transcriptionProvider: form.transcriptionProvider,
    ...(transcriptionKey === '' || isBrowser ? {} : { transcriptionKey }),
    transcriptionModel: isBrowser ? null : form.transcriptionModel.trim() || null,
    speechProvider: form.speechProvider,
    ...(speechKey === '' || isBrowserVoice ? {} : { speechKey }),
    speechVoice: isBrowserVoice ? null : form.speechVoice.trim() || null,
  };
}

export function isAssistantFormDirty(form: AssistantFormData, saved: AssistantSettings): boolean {
  return (
    form.apiKey.trim() !== '' ||
    form.instructions.trim() !== (saved.instructions ?? '') ||
    form.vocabulary.trim() !== (saved.vocabulary ?? '') ||
    form.transcriptionProvider !== saved.transcription.provider ||
    form.transcriptionKey.trim() !== '' ||
    form.transcriptionModel.trim() !== (saved.transcription.model ?? '') ||
    form.speechProvider !== saved.speech.provider ||
    form.speechKey.trim() !== '' ||
    form.speechVoice.trim() !== (saved.speech.voice ?? '')
  );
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
