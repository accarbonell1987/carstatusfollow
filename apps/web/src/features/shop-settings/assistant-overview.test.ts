import { describe, expect, it } from 'vitest';

import { assistantKeyRows, assistantTaskRows, isAssistantOn } from './assistant-overview';

import type { AssistantSettings } from '@/types/entities';

const settings = (changes: Partial<AssistantSettings> = {}): AssistantSettings => ({
  isConfigured: true,
  keyHint: 'AbCd',
  instructions: null,
  vocabulary: null,
  transcription: { provider: 'openai', isConfigured: true, keyHint: '1234', model: null },
  speech: {
    provider: 'browser',
    isConfigured: false,
    keyHint: null,
    voice: null,
    usesTranscriptionKey: false,
  },
  reception: { provider: 'claude', model: null, isConfigured: true },
  summary: { provider: 'openai', model: 'gpt-5.6-terra', isConfigured: true },
  deepseek: { isConfigured: false, keyHint: null },
  updatedAt: null,
  ...changes,
});

describe('assistantTaskRows', () => {
  it('says which AI does each task, with its model, and whether it is ready', () => {
    const rows = assistantTaskRows(
      settings({ reception: { provider: 'deepseek', model: null, isConfigured: false } })
    );

    expect(
      rows.map(({ id, provider, detail, status }) => ({ id, provider, detail, status }))
    ).toEqual([
      { id: 'reception', provider: 'DeepSeek', detail: 'deepseek-flash', status: 'missing-key' },
      { id: 'summary', provider: 'OpenAI', detail: 'gpt-5.6-terra', status: 'ready' },
      { id: 'dictation', provider: 'OpenAI', detail: 'gpt-4o-mini-transcribe', status: 'ready' },
      { id: 'speech', provider: 'La voz del celular', detail: null, status: 'free' },
    ]);
    expect(rows.map((row) => row.panel)).toEqual(['reception', 'summary', 'voice', 'voice']);
  });

  it('shows the free browser dictation and the OpenAI voice', () => {
    const [, , dictation, speech] = assistantTaskRows(
      settings({
        transcription: { provider: 'browser', isConfigured: false, keyHint: null, model: null },
        speech: {
          provider: 'openai',
          isConfigured: true,
          keyHint: '9999',
          voice: 'coral',
          usesTranscriptionKey: false,
        },
      })
    );

    expect(dictation).toMatchObject({ provider: 'El navegador', status: 'free' });
    expect(speech).toMatchObject({ provider: 'OpenAI', detail: 'voz coral', status: 'ready' });
  });
});

describe('assistantKeyRows', () => {
  it('lists each account once, with the tasks that use it', () => {
    const rows = assistantKeyRows(settings());

    expect(rows).toEqual([
      {
        id: 'claude',
        panel: 'claude-key',
        name: 'Claude',
        hint: 'AbCd',
        usedBy: ['Recepción y diagnóstico'],
      },
      {
        id: 'openai',
        panel: 'voice',
        name: 'OpenAI',
        hint: '1234',
        usedBy: ['Resúmenes del historial', 'Dictado'],
      },
      { id: 'deepseek', panel: 'deepseek-key', name: 'DeepSeek', hint: null, usedBy: [] },
    ]);
  });

  it('adds Deepgram only for a shop that still dictates with it', () => {
    const rows = assistantKeyRows(
      settings({
        transcription: { provider: 'deepgram', isConfigured: true, keyHint: 'dg12', model: null },
      })
    );

    expect(rows.at(-1)).toEqual({
      id: 'deepgram',
      panel: 'voice',
      name: 'Deepgram',
      hint: 'dg12',
      usedBy: ['Dictado'],
    });
    expect(rows.find((row) => row.id === 'openai')?.hint).toBeNull();
  });
});

describe('isAssistantOn', () => {
  it('is on while a text task has its key', () => {
    const off = { provider: 'claude' as const, model: null, isConfigured: false };

    expect(isAssistantOn(settings())).toBe(true);
    expect(isAssistantOn(settings({ reception: off, summary: off }))).toBe(false);
  });
});
