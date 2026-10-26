import { describe, expect, it } from 'vitest';

import { TranscriptionFailedError, TranscriptionKeyRejectedError } from '../errors.js';

import { DeepgramTranscriber } from './deepgram-transcriber.js';
import type { Fetch } from './http-response.js';
import { OpenAiTranscriber } from './openai-transcriber.js';
import type { TranscriptionRequest } from './transcriber.js';

interface Call {
  url: string;
  init: RequestInit;
}

/** A fetch that answers what the test says and remembers what it was asked. */
function scriptedFetch(status: number, body: unknown) {
  const calls: Call[] = [];
  const fetchFn: Fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    calls.push({ url, init: init ?? {} });
    return Promise.resolve(
      new Response(typeof body === 'string' ? body : JSON.stringify(body), { status })
    );
  };
  return { calls, fetchFn };
}

const request = (changes: Partial<TranscriptionRequest> = {}): TranscriptionRequest => ({
  apiKey: 'shop-key',
  model: 'a-model',
  audio: new Uint8Array([1, 2, 3]),
  contentType: 'audio/webm',
  context: 'Recepción de un vehículo en un taller mecánico.',
  terms: ['pastillas', 'Hilux'],
  ...changes,
});

describe('OpenAiTranscriber', () => {
  it("sends the note in Spanish with the shop's words as the prompt", async () => {
    const { calls, fetchFn } = scriptedFetch(200, { text: ' Cambio de pastillas ' });

    const text = await new OpenAiTranscriber(fetchFn).transcribe(request());

    expect(text).toBe('Cambio de pastillas');
    const [call] = calls;
    expect(call?.url).toBe('https://api.openai.com/v1/audio/transcriptions');
    expect(call?.init.headers).toEqual({ Authorization: 'Bearer shop-key' });
    const form = call?.init.body as FormData;
    expect(form.get('model')).toBe('a-model');
    expect(form.get('language')).toBe('es');
    expect(form.get('prompt')).toBe(
      'Recepción de un vehículo en un taller mecánico. Palabras que pueden aparecer: pastillas, Hilux.'
    );
    expect((form.get('file') as File).name).toBe('voice-note.webm');
  });

  it('still tells what is being dictated when the shop has no words yet', async () => {
    const { calls, fetchFn } = scriptedFetch(200, { text: 'Hola' });

    await new OpenAiTranscriber(fetchFn).transcribe(
      request({ context: 'Dictado en un taller mecánico.', terms: [] })
    );

    expect((calls[0]?.init.body as FormData).get('prompt')).toBe('Dictado en un taller mecánico.');
  });

  it('tells a rejected key or an empty account from a passing failure', async () => {
    const rejected = scriptedFetch(401, { error: { code: 'invalid_api_key' } });
    const noCredit = scriptedFetch(429, { error: { code: 'insufficient_quota' } });
    const busy = scriptedFetch(503, 'busy');

    await expect(new OpenAiTranscriber(rejected.fetchFn).transcribe(request())).rejects.toThrow(
      TranscriptionKeyRejectedError
    );
    await expect(new OpenAiTranscriber(noCredit.fetchFn).transcribe(request())).rejects.toThrow(
      TranscriptionKeyRejectedError
    );
    await expect(new OpenAiTranscriber(busy.fetchFn).transcribe(request())).rejects.toThrow(
      TranscriptionFailedError
    );
  });
});

describe('DeepgramTranscriber', () => {
  it("sends the raw note with the shop's words as key terms", async () => {
    const { calls, fetchFn } = scriptedFetch(200, {
      results: { channels: [{ alternatives: [{ transcript: 'Hilux con ruido ' }] }] },
    });

    const text = await new DeepgramTranscriber(fetchFn).transcribe(request());

    expect(text).toBe('Hilux con ruido');
    const url = new URL(calls[0]?.url ?? '');
    expect(url.origin + url.pathname).toBe('https://api.deepgram.com/v1/listen');
    expect(url.searchParams.get('model')).toBe('a-model');
    expect(url.searchParams.get('language')).toBe('es');
    expect(url.searchParams.getAll('keyterm')).toEqual(['pastillas', 'Hilux']);
    expect(calls[0]?.init.headers).toEqual({
      Authorization: 'Token shop-key',
      'Content-Type': 'audio/webm',
    });
  });

  it('treats an account without credit as a key problem', async () => {
    const { fetchFn } = scriptedFetch(402, 'Payment Required');

    await expect(new DeepgramTranscriber(fetchFn).transcribe(request())).rejects.toThrow(
      TranscriptionKeyRejectedError
    );
  });

  it('fails plainly when the answer has no transcript', async () => {
    const { fetchFn } = scriptedFetch(200, { metadata: {} });

    await expect(new DeepgramTranscriber(fetchFn).transcribe(request())).rejects.toThrow(
      TranscriptionFailedError
    );
  });
});
