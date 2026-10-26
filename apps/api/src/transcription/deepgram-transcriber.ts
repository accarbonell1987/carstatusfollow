import { z } from 'zod';

import { TranscriptionFailedError } from '../errors.js';

import { sendTranscription, type Fetch } from './http-response.js';
import type { Transcriber, TranscriptionRequest } from './transcriber.js';

const ENDPOINT = 'https://api.deepgram.com/v1/listen';

const ResponseSchema = z.object({
  results: z.object({
    channels: z.array(z.object({ alternatives: z.array(z.object({ transcript: z.string() })) })),
  }),
});

/**
 * Deepgram's Nova models; key terms tell it which words the shop uses. It has no free-text
 * prompt, so the request's context is not sent.
 */
export class DeepgramTranscriber implements Transcriber {
  constructor(private readonly fetchFn: Fetch = fetch) {}

  async transcribe(request: TranscriptionRequest): Promise<string> {
    const query = new URLSearchParams({
      model: request.model,
      language: 'es',
      smart_format: 'true',
    });
    request.terms.forEach((term) => {
      query.append('keyterm', term);
    });
    const body = await sendTranscription(
      this.fetchFn,
      'Deepgram',
      `${ENDPOINT}?${query.toString()}`,
      {
        method: 'POST',
        headers: { Authorization: `Token ${request.apiKey}`, 'Content-Type': request.contentType },
        body: request.audio,
      },
      // 402 is an account without credit.
      (status) => status === 401 || status === 402 || status === 403
    );
    const parsed = ResponseSchema.safeParse(body);
    if (!parsed.success) {
      throw new TranscriptionFailedError('Deepgram answered without text');
    }
    const [channel] = parsed.data.results.channels;
    return channel?.alternatives[0]?.transcript.trim() ?? '';
  }
}
