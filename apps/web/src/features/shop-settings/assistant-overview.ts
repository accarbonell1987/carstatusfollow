import { languageProviderOptions } from './shop-settings.constants';
import { savedOpenAiKeyHint } from './shop-settings.types';

import { transcriptionProviderOptions } from '@/shared';
import type { AssistantSettings, LanguageProvider, LanguageSettings } from '@/types/entities';

/**
 * The assistant's tab at a glance: one row per task (which AI does it and whether it is ready)
 * and one per account key. Each row opens the panel where it changes.
 */

/** The side panels of the tab, one per thing the owner edits or tries. */
export type AssistantPanel =
  'reception' | 'summary' | 'voice' | 'claude-key' | 'deepseek-key' | 'knowledge' | 'try';

/** The sections the form saves apart; each panel edits one of them, or none. */
export type AssistantSection = 'claude' | 'voice' | 'models';

export const PANEL_SECTION: Record<AssistantPanel, AssistantSection | null> = {
  reception: 'models',
  summary: 'models',
  'deepseek-key': 'models',
  voice: 'voice',
  'claude-key': 'claude',
  knowledge: 'claude',
  try: null,
};

/** Ready: it works. Missing key: it is picked but its account has no key. Free: no account. */
export type AssistantTaskStatus = 'ready' | 'missing-key' | 'free';

export interface AssistantTaskRow {
  id: 'reception' | 'summary' | 'dictation' | 'speech';
  panel: AssistantPanel;
  title: string;
  uses: string;
  /** "Claude", "OpenAI", "El navegador". */
  provider: string;
  /** The model or voice, when the provider has a choice. */
  detail: string | null;
  status: AssistantTaskStatus;
}

export interface AssistantKeyRow {
  id: 'claude' | 'openai' | 'deepseek' | 'deepgram';
  panel: AssistantPanel;
  name: string;
  /** The key's last characters; null without a key. */
  hint: string | null;
  /** The tasks that use it now. */
  usedBy: string[];
}

const TASK_TITLES = {
  reception: 'Recepción y diagnóstico',
  summary: 'Resúmenes del historial',
  dictation: 'Dictado',
  speech: 'Voz para escuchar resúmenes',
} as const;

export function languageProviderName(provider: LanguageProvider): string {
  return languageProviderOptions.find((option) => option.value === provider)?.title ?? provider;
}

/** The model the task runs: the one picked, or the provider's default. */
function languageModelOf(settings: LanguageSettings): string | null {
  const models = languageProviderOptions.find(
    (option) => option.value === settings.provider
  )?.models;
  return settings.model ?? models?.[0]?.id ?? null;
}

function languageTaskRow(
  id: 'reception' | 'summary',
  uses: string,
  settings: LanguageSettings
): AssistantTaskRow {
  return {
    id,
    panel: id,
    title: TASK_TITLES[id],
    uses,
    provider: languageProviderName(settings.provider),
    detail: languageModelOf(settings),
    status: settings.isConfigured ? 'ready' : 'missing-key',
  };
}

function dictationRow({ transcription }: AssistantSettings): AssistantTaskRow {
  const base = {
    id: 'dictation' as const,
    panel: 'voice' as const,
    title: TASK_TITLES.dictation,
    uses: 'Todos los micrófonos y las notas de voz',
  };
  if (transcription.provider === 'browser') {
    return { ...base, provider: 'El navegador', detail: null, status: 'free' };
  }
  const option = transcriptionProviderOptions.find(({ value }) => value === transcription.provider);
  return {
    ...base,
    provider: option?.label ?? transcription.provider,
    detail: transcription.model ?? option?.defaultModel ?? null,
    status: transcription.isConfigured ? 'ready' : 'missing-key',
  };
}

function speechRow({ speech }: AssistantSettings): AssistantTaskRow {
  const base = {
    id: 'speech' as const,
    panel: 'voice' as const,
    title: TASK_TITLES.speech,
    uses: 'Escuchar en el historial',
  };
  if (speech.provider === 'browser') {
    return { ...base, provider: 'La voz del celular', detail: null, status: 'free' };
  }
  return {
    ...base,
    provider: 'OpenAI',
    detail: speech.voice === null ? null : `voz ${speech.voice}`,
    status: speech.isConfigured ? 'ready' : 'missing-key',
  };
}

export function assistantTaskRows(settings: AssistantSettings): AssistantTaskRow[] {
  return [
    languageTaskRow(
      'reception',
      'Completar con IA en Nueva recepción y en Diagnóstico',
      settings.reception
    ),
    languageTaskRow('summary', 'Resumir y Preguntale al historial', settings.summary),
    dictationRow(settings),
    speechRow(settings),
  ];
}

/** The text tasks a language provider does now. */
function languageTasksOf(settings: AssistantSettings, provider: LanguageProvider): string[] {
  return [
    settings.reception.provider === provider ? TASK_TITLES.reception : null,
    settings.summary.provider === provider ? TASK_TITLES.summary : null,
  ].filter((task) => task !== null);
}

/**
 * The shop's accounts, each key loaded once: Claude's, OpenAI's (from the voice panel, shared
 * by every task that runs on OpenAI), DeepSeek's, and Deepgram's only for a shop that still
 * dictates with it.
 */
export function assistantKeyRows(settings: AssistantSettings): AssistantKeyRow[] {
  const { transcription, speech, deepseek } = settings;
  const rows: AssistantKeyRow[] = [
    {
      id: 'claude',
      panel: 'claude-key',
      name: 'Claude',
      hint: settings.isConfigured ? settings.keyHint : null,
      usedBy: languageTasksOf(settings, 'claude'),
    },
    {
      id: 'openai',
      panel: 'voice',
      name: 'OpenAI',
      hint: savedOpenAiKeyHint(settings),
      usedBy: [
        ...languageTasksOf(settings, 'openai'),
        ...(transcription.provider === 'openai' ? [TASK_TITLES.dictation] : []),
        ...(speech.provider === 'openai' ? [TASK_TITLES.speech] : []),
      ],
    },
    {
      id: 'deepseek',
      panel: 'deepseek-key',
      name: 'DeepSeek',
      hint: deepseek.isConfigured ? deepseek.keyHint : null,
      usedBy: languageTasksOf(settings, 'deepseek'),
    },
  ];
  if (transcription.provider === 'deepgram') {
    rows.push({
      id: 'deepgram',
      panel: 'voice',
      name: 'Deepgram',
      hint: transcription.isConfigured ? transcription.keyHint : null,
      usedBy: [TASK_TITLES.dictation],
    });
  }
  return rows;
}

/** On while at least one text task has its key. */
export function isAssistantOn(settings: AssistantSettings): boolean {
  return settings.reception.isConfigured || settings.summary.isConfigured;
}
