import type { AssistantSettings, LanguageProvider, LanguageSettings } from '@/types/entities';

/**
 * The assistant's page at a glance: one row per task, with the AI that does it and whether it
 * works. The plan pays for it and the platform picks the models, so nothing here changes.
 */

/** The side panels of the page: what the owner tells the assistant, and a try. */
export type AssistantPanel = 'knowledge' | 'try';

/** Ready: it works. Off: the platform cannot run it now. Phone: the phone does it, free. */
export type AssistantTaskStatus = 'ready' | 'off' | 'phone';

export interface AssistantTaskRow {
  id: 'reception' | 'summary' | 'dictation' | 'speech';
  title: string;
  uses: string;
  /** "Claude", "OpenAI", "El celular". */
  provider: string;
  /** The model, for a text task. */
  detail: string | null;
  status: AssistantTaskStatus;
}

const LANGUAGE_PROVIDER_NAMES: Record<LanguageProvider, string> = {
  claude: 'Claude',
  openai: 'OpenAI',
  deepseek: 'DeepSeek',
};

export function languageProviderName(provider: LanguageProvider): string {
  return LANGUAGE_PROVIDER_NAMES[provider];
}

function languageTaskRow(
  id: 'reception' | 'summary',
  title: string,
  uses: string,
  settings: LanguageSettings
): AssistantTaskRow {
  return {
    id,
    title,
    uses,
    provider: languageProviderName(settings.provider),
    detail: settings.model,
    status: settings.isConfigured ? 'ready' : 'off',
  };
}

export function assistantTaskRows(settings: AssistantSettings): AssistantTaskRow[] {
  const { transcription, speech } = settings;
  return [
    languageTaskRow(
      'reception',
      'Recepción y diagnóstico',
      'Completar con IA en Nueva recepción y en Diagnóstico',
      settings.reception
    ),
    languageTaskRow(
      'summary',
      'Resúmenes del historial',
      'Resumir y Preguntale al historial',
      settings.summary
    ),
    {
      id: 'dictation',
      title: 'Dictado',
      uses: 'Todos los micrófonos',
      provider: transcription.isConfigured
        ? transcription.provider === 'deepgram'
          ? 'Deepgram'
          : 'OpenAI'
        : 'El celular',
      detail: null,
      status: transcription.isConfigured ? 'ready' : 'phone',
    },
    {
      id: 'speech',
      title: 'Voz para escuchar resúmenes',
      uses: 'Escuchar en el historial',
      provider: speech.isConfigured ? 'OpenAI' : 'La voz del celular',
      detail: null,
      status: speech.isConfigured ? 'ready' : 'phone',
    },
  ];
}

/** On while at least one text task can run. */
export function isAssistantOn(settings: AssistantSettings): boolean {
  return settings.reception.isConfigured || settings.summary.isConfigured;
}
