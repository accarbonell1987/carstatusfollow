import { describe, expect, it } from 'vitest';

import { assistantTaskRows, isAssistantOn } from './assistant-overview';

import type { AssistantSettings } from '@/types/entities';

const settings = (changes: Partial<AssistantSettings> = {}): AssistantSettings => ({
  instructions: null,
  vocabulary: null,
  reception: {
    provider: 'claude',
    model: 'claude-opus-5-5',
    isConfigured: true,
    readsImages: true,
  },
  summary: { provider: 'openai', model: 'gpt-5.6-luna', isConfigured: true, readsImages: true },
  transcription: { provider: 'openai', isConfigured: true },
  speech: { provider: 'browser', isConfigured: false },
  updatedAt: null,
  ...changes,
});

describe('assistantTaskRows', () => {
  it('says which AI does each task, with its model, and whether it works', () => {
    const rows = assistantTaskRows(
      settings({
        reception: {
          provider: 'deepseek',
          model: 'deepseek-flash',
          isConfigured: false,
          readsImages: true,
        },
      })
    );

    expect(
      rows.map(({ id, provider, detail, status }) => ({ id, provider, detail, status }))
    ).toEqual([
      { id: 'reception', provider: 'DeepSeek', detail: 'deepseek-flash', status: 'off' },
      { id: 'summary', provider: 'OpenAI', detail: 'gpt-5.6-luna', status: 'ready' },
      { id: 'dictation', provider: 'OpenAI', detail: null, status: 'ready' },
      { id: 'speech', provider: 'La voz del celular', detail: null, status: 'phone' },
    ]);
  });

  it('leaves dictation to the phone when the platform does not hear', () => {
    const [, , dictation] = assistantTaskRows(
      settings({ transcription: { provider: 'browser', isConfigured: false } })
    );

    expect(dictation).toMatchObject({ provider: 'El celular', status: 'phone' });
  });
});

describe('isAssistantOn', () => {
  it('is on while a text task can run', () => {
    const off = {
      provider: 'claude',
      model: 'claude-opus-5-5',
      isConfigured: false,
      readsImages: true,
    } as const;

    expect(isAssistantOn(settings())).toBe(true);
    expect(isAssistantOn(settings({ reception: off, summary: off }))).toBe(false);
  });
});
