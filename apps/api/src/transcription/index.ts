import { DeepgramTranscriber } from './deepgram-transcriber.js';
import { OpenAiTranscriber } from './openai-transcriber.js';
import type { Transcribers } from './transcriber.js';

export type { Transcriber, Transcribers, TranscriptionRequest } from './transcriber.js';
export type { Fetch } from './http-response.js';
export { DeepgramTranscriber } from './deepgram-transcriber.js';
export { FakeTranscriber } from './fake-transcriber.js';
export { OpenAiTranscriber } from './openai-transcriber.js';

/** The providers the API calls, each with its own adapter. */
export function createTranscribers(): Transcribers {
  return { openai: new OpenAiTranscriber(), deepgram: new DeepgramTranscriber() };
}
