import type { ServerTranscriptionProvider } from '../domain/transcription.js';

export interface TranscriptionRequest {
  /** The shop's own key: each shop pays its provider. */
  apiKey: string;
  model: string;
  audio: Uint8Array;
  /** A base type from domain/transcription.ts, without codecs. */
  contentType: string;
  /** What is being dictated, in a sentence (the view's own, or a generic one). */
  context: string;
  /** Words to expect: the shop's vocabulary, its catalog, vehicle makes. */
  terms: readonly string[];
}

/** Turns a voice note into text. Throws the TRANSCRIPTION_* errors the shop can act on. */
export interface Transcriber {
  transcribe(request: TranscriptionRequest): Promise<string>;
}

/** One adapter per provider the API calls. */
export type Transcribers = Record<ServerTranscriptionProvider, Transcriber>;
