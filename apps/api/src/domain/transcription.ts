/**
 * Voice notes at the counter. Claude does not take audio, so a transcription provider turns the
 * note into text first. Each shop picks its own and pays it with its own key; "browser" means
 * the phone's own dictation, which never reaches the API.
 */

export const TRANSCRIPTION_PROVIDERS = ['browser', 'openai', 'deepgram'] as const;

export type TranscriptionProvider = (typeof TRANSCRIPTION_PROVIDERS)[number];

/** The providers the API calls; "browser" is not one of them. */
export type ServerTranscriptionProvider = Exclude<TranscriptionProvider, 'browser'>;

export function isTranscriptionProvider(value: string): value is TranscriptionProvider {
  return (TRANSCRIPTION_PROVIDERS as readonly string[]).includes(value);
}

/** The model each provider runs when the owner names none. */
export const DEFAULT_TRANSCRIPTION_MODELS: Record<ServerTranscriptionProvider, string> = {
  openai: 'gpt-4o-mini-transcribe',
  deepgram: 'nova-3',
};

/** The web stops recording at three minutes; a reception rarely takes two. */
export const MAX_INTAKE_AUDIO_SECONDS = 180;

/** Three minutes of what a phone records is a few MB; this only stops a file nobody meant. */
export const MAX_INTAKE_AUDIO_BYTES = 20 * 1024 * 1024;

/** What MediaRecorder produces in Chrome, Safari and Android, and what both providers read. */
export const audioExtensions: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
};

/** "audio/webm;codecs=opus" is "audio/webm"; null when it is not audio the providers read. */
export function audioTypeOf(contentType: string): string | null {
  const base = contentType.split(';')[0]?.trim().toLowerCase() ?? '';
  return base in audioExtensions ? base : null;
}

/** The voice note sits next to its draft, so removing the folder removes it. */
export function intakeAudioKey(shopId: string, draftId: string, contentType: string): string {
  return `shops/${shopId}/intakes/${draftId}/audio.${audioExtensions[contentType] ?? 'bin'}`;
}

/** How long voice notes are kept unless the server says otherwise. */
export const DEFAULT_INTAKE_AUDIO_RETENTION_DAYS = 90;

const MAX_TERMS = 60;
const MAX_TERM_LENGTH = 40;

/**
 * The words a provider should expect, so it writes "pastillas" and "Hilux" and not what it
 * thinks it heard: the shop's own words first, then its services and parts. Each term once,
 * short ones only, and few enough for every provider's limit.
 */
export function transcriptionTerms(sources: {
  vocabulary: string | null;
  catalog: readonly string[];
}): string[] {
  const vocabulary = (sources.vocabulary ?? '').split(/[\n,;=]+/).map((term) => term.trim());
  const seen = new Set<string>();
  const terms: string[] = [];
  for (const term of [...vocabulary, ...sources.catalog]) {
    const key = term.toLowerCase();
    if (term === '' || term.length > MAX_TERM_LENGTH || seen.has(key)) {
      continue;
    }
    seen.add(key);
    terms.push(term);
    if (terms.length === MAX_TERMS) {
      break;
    }
  }
  return terms;
}

/** The text the assistant reads and the order keeps: what was said, then what was typed. */
export function combineDictation(transcript: string | null, text: string): string {
  return [transcript, text]
    .map((part) => part?.trim() ?? '')
    .filter(Boolean)
    .join('\n\n');
}
