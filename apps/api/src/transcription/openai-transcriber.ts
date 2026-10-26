import { z } from 'zod';

import { audioExtensions } from '../domain/transcription.js';
import { TranscriptionFailedError } from '../errors.js';

import { sendTranscription, type Fetch } from './http-response.js';
import type { Transcriber, TranscriptionRequest } from './transcriber.js';

const ENDPOINT = 'https://api.openai.com/v1/audio/transcriptions';

const ResponseSchema = z.object({ text: z.string() });

/**
 * OpenAI's transcription models. The prompt names the view being dictated and carries the
 * shop's words, which is how they learn that "pastillas" is a part and not a typo.
 */
export class OpenAiTranscriber implements Transcriber {
  constructor(private readonly fetchFn: Fetch = fetch) {}

  async transcribe(request: TranscriptionRequest): Promise<string> {
    const form = new FormData();
    const extension = audioExtensions[request.contentType] ?? 'webm';
    form.append(
      'file',
      new Blob([request.audio], { type: request.contentType }),
      `voice-note.${extension}`
    );
    form.append('model', request.model);
    form.append('language', 'es');
    form.append('response_format', 'json');
    // The context goes alone when the shop has no words yet: it still tells what is dictated.
    form.append(
      'prompt',
      request.terms.length > 0
        ? `${request.context} Palabras que pueden aparecer: ${request.terms.join(', ')}.`
        : request.context
    );
    const body = await sendTranscription(
      this.fetchFn,
      'OpenAI',
      ENDPOINT,
      { method: 'POST', headers: { Authorization: `Bearer ${request.apiKey}` }, body: form },
      // 401 is a wrong key; a 429 for quota means the account has no credit left.
      (status, text) => status === 401 || status === 403 || text.includes('insufficient_quota')
    );
    const parsed = ResponseSchema.safeParse(body);
    if (!parsed.success) {
      throw new TranscriptionFailedError('OpenAI answered without text');
    }
    return parsed.data.text.trim();
  }
}
