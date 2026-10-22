import type { Transcriber, TranscriptionRequest } from './transcriber.js';

/** Answers with what the test set, so tests never reach a provider. */
export class FakeTranscriber implements Transcriber {
  readonly requests: TranscriptionRequest[] = [];
  text = 'Corolla AB123CD, pide cambio de aceite';
  /** Thrown instead of answering, to test how failures reach the shop. */
  failure: Error | null = null;

  transcribe(request: TranscriptionRequest): Promise<string> {
    this.requests.push(request);
    return this.failure ? Promise.reject(this.failure) : Promise.resolve(this.text);
  }
}
