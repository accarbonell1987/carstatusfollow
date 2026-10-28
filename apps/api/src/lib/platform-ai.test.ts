import { describe, expect, it } from 'vitest';

import { createPlatformAi, describePlatformAi } from './platform-ai.js';

describe('createPlatformAi', () => {
  it('runs every text task on Claude and hears with OpenAI when the server has their keys', () => {
    const platform = createPlatformAi({ ANTHROPIC_API_KEY: 'a', OPENAI_API_KEY: 'o' });

    expect(platform).toMatchObject({
      keys: { claude: 'a', openai: 'o' },
      reception: { provider: 'claude', id: 'claude-opus-5-5' },
      summary: { provider: 'claude', id: 'claude-opus-5-5' },
      transcription: { provider: 'openai', model: null },
    });
  });

  it('takes the model of each task and the transcriber from the server', () => {
    const platform = createPlatformAi({
      DEEPGRAM_API_KEY: 'd',
      AI_RECEPTION_MODEL: 'gpt-5.6-luna',
      AI_SUMMARY_MODEL: 'deepseek-flash',
      AI_TRANSCRIPTION_PROVIDER: 'deepgram',
      AI_TRANSCRIPTION_MODEL: 'nova-3',
    });

    expect(platform.reception).toMatchObject({ provider: 'openai', id: 'gpt-5.6-luna' });
    expect(platform.summary).toMatchObject({ provider: 'deepseek', id: 'deepseek-flash' });
    expect(platform.transcription).toEqual({ provider: 'deepgram', model: 'nova-3' });
  });

  it('leaves dictation to the phone without a transcriber, and says what is off', () => {
    const platform = createPlatformAi({});

    expect(platform.transcription).toBeNull();
    expect(describePlatformAi(platform)).toBe(
      'reception claude-opus-5-5 (no key: off), summaries claude-opus-5-5 (no key: off), dictation on the phone, voice on the phone'
    );
  });
});
