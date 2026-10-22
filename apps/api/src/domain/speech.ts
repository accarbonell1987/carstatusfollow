/**
 * Reading history summaries aloud. Each shop picks who speaks and pays it with its own key;
 * "browser" means the phone's own voice, which never reaches the API.
 */

export const SPEECH_PROVIDERS = ['browser', 'openai'] as const;

export type SpeechProvider = (typeof SPEECH_PROVIDERS)[number];

/** The providers the API calls; "browser" is not one of them. */
export type ServerSpeechProvider = Exclude<SpeechProvider, 'browser'>;

export function isSpeechProvider(value: string): value is SpeechProvider {
  return (SPEECH_PROVIDERS as readonly string[]).includes(value);
}

/** The voices OpenAI's speech models offer. */
export const OPENAI_VOICES = [
  'alloy',
  'ash',
  'ballad',
  'coral',
  'echo',
  'fable',
  'nova',
  'onyx',
  'sage',
  'shimmer',
  'verse',
] as const;

/** The voice each provider uses when the owner picks none. */
export const DEFAULT_SPEECH_VOICES: Record<ServerSpeechProvider, string> = { openai: 'coral' };

export const SPEECH_MODELS: Record<ServerSpeechProvider, string> = { openai: 'gpt-4o-mini-tts' };

/** A summary is a few sentences; this only stops a request nobody meant. */
export const MAX_SPEECH_TEXT_LENGTH = 2000;

/** Each reading gets its own name, so a cached link never plays an older text. */
export function summaryAudioKey(shopId: string, vehicleId: string, summaryId: string): string {
  return `shops/${shopId}/vehicles/${vehicleId}/summary/${summaryId}-${String(Date.now())}.mp3`;
}
