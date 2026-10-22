import type { SpeechAudio, SpeechRequest, SpeechSynthesizer } from './speech-synthesizer.js';

/** Answers with a few bytes of "audio", so tests never reach a provider. */
export class FakeSpeechSynthesizer implements SpeechSynthesizer {
  readonly requests: SpeechRequest[] = [];
  /** Thrown instead of answering, to test how failures reach the shop. */
  failure: Error | null = null;

  synthesize(request: SpeechRequest): Promise<SpeechAudio> {
    this.requests.push(request);
    return this.failure
      ? Promise.reject(this.failure)
      : Promise.resolve({ audio: new Uint8Array([73, 68, 51]), contentType: 'audio/mpeg' });
  }
}
