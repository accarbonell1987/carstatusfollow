import { describe, expect, it } from 'vitest';

import { SpeechFailedError, SpeechKeyRejectedError } from '../errors.js';
import type { Fetch } from '../lib/provider-request.js';

import { OpenAiSpeechSynthesizer } from './openai-speech-synthesizer.js';

const request = { apiKey: 'shop-key', model: 'gpt-4o-mini-tts', voice: 'coral', text: 'Hola' };

function answering(status: number, body: string | Uint8Array) {
  const calls: RequestInit[] = [];
  const fetchFn: Fetch = (_input, init) => {
    calls.push(init ?? {});
    return Promise.resolve(new Response(body, { status }));
  };
  return { calls, fetchFn };
}

describe('OpenAiSpeechSynthesizer', () => {
  it('asks for MP3 in the chosen voice, with how to sound', async () => {
    const { calls, fetchFn } = answering(200, new Uint8Array([1, 2, 3]));

    const result = await new OpenAiSpeechSynthesizer(fetchFn).synthesize(request);

    expect(result).toEqual({ audio: new Uint8Array([1, 2, 3]), contentType: 'audio/mpeg' });
    expect(calls[0]?.headers).toMatchObject({ Authorization: 'Bearer shop-key' });
    expect(JSON.parse(calls[0]?.body as string)).toMatchObject({
      model: 'gpt-4o-mini-tts',
      voice: 'coral',
      input: 'Hola',
      response_format: 'mp3',
    });
  });

  it('tells a rejected key from a passing failure', async () => {
    await expect(
      new OpenAiSpeechSynthesizer(answering(401, 'no').fetchFn).synthesize(request)
    ).rejects.toThrow(SpeechKeyRejectedError);
    await expect(
      new OpenAiSpeechSynthesizer(answering(500, 'busy').fetchFn).synthesize(request)
    ).rejects.toThrow(SpeechFailedError);
    await expect(
      new OpenAiSpeechSynthesizer(answering(200, new Uint8Array()).fetchFn).synthesize(request)
    ).rejects.toThrow(SpeechFailedError);
  });
});
