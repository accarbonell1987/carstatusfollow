import type { ServerSpeechProvider } from '../domain/speech.js';

export interface SpeechRequest {
  /** The shop's own key: each shop pays its provider. */
  apiKey: string;
  model: string;
  voice: string;
  text: string;
}

export interface SpeechAudio {
  audio: Uint8Array;
  contentType: string;
}

/** Reads a text aloud. Throws the SPEECH_* errors the shop can act on. */
export interface SpeechSynthesizer {
  synthesize(request: SpeechRequest): Promise<SpeechAudio>;
}

/** One adapter per provider the API calls. */
export type SpeechSynthesizers = Record<ServerSpeechProvider, SpeechSynthesizer>;
