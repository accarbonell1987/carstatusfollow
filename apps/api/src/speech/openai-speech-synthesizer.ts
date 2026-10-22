import { SpeechFailedError, SpeechKeyRejectedError } from '../errors.js';
import { sendProviderRequest, type Fetch } from '../lib/provider-request.js';

import type { SpeechAudio, SpeechRequest, SpeechSynthesizer } from './speech-synthesizer.js';

const ENDPOINT = 'https://api.openai.com/v1/audio/speech';

// The speech models take instructions on how to sound, not only what to say.
const INSTRUCTIONS =
  'Hablá en español latinoamericano, con tono claro, tranquilo y profesional, como un mecánico que le cuenta a un colega el estado de un vehículo.';

/** OpenAI's speech models, as MP3 every phone plays. */
export class OpenAiSpeechSynthesizer implements SpeechSynthesizer {
  constructor(private readonly fetchFn: Fetch = fetch) {}

  async synthesize(request: SpeechRequest): Promise<SpeechAudio> {
    const response = await sendProviderRequest(
      this.fetchFn,
      'OpenAI',
      ENDPOINT,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${request.apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: request.model,
          voice: request.voice,
          input: request.text,
          instructions: INSTRUCTIONS,
          response_format: 'mp3',
        }),
      },
      (status, text) => status === 401 || status === 403 || text.includes('insufficient_quota'),
      {
        rejected: () => new SpeechKeyRejectedError(),
        failed: (reason) => new SpeechFailedError(reason),
      }
    );
    const audio = new Uint8Array(await response.arrayBuffer());
    if (audio.length === 0) {
      throw new SpeechFailedError('OpenAI answered without audio');
    }
    return { audio, contentType: 'audio/mpeg' };
  }
}
