'use client';

import { Alert, AlertDescription, FieldGroup } from '@core/ui';
import { ImageOffIcon } from 'lucide-react';

import { languageProviderOptions } from '../shop-settings.constants';
import { savedOpenAiKeyHint, type AssistantFormData } from '../shop-settings.types';

import { DeepSeekKeyField } from './deepseek-key-field';
import { LanguageTaskPicker } from './language-task-picker';

import type { AssistantSettings, LanguageProvider } from '@/types/entities';

/** The reception and the dictations, or the history summaries and questions. */
export type LanguageTask = 'reception' | 'summary';

interface LanguageTaskFieldsProps {
  task: LanguageTask;
  settings: AssistantSettings;
  formData: AssistantFormData;
  isSaving: boolean;
  isKeyMissing: (provider: LanguageProvider) => boolean;
  onFormChange: (formData: AssistantFormData) => void;
}

const MISSING_KEYS: Record<LanguageProvider, string> = {
  claude: 'Falta la clave de Claude: cargala en Claves del taller.',
  openai:
    'Falta la clave de OpenAI: cargala en Claves del taller, que la comparte con el dictado y la voz.',
  deepseek: 'Falta la clave de DeepSeek: pegala abajo.',
};

const TASK_FIELDS = {
  reception: { provider: 'receptionProvider', model: 'receptionModel' },
  summary: { provider: 'summaryProvider', model: 'summaryModel' },
} as const;

/** Whether the picked model reads photos; unknown models are assumed to. */
function readsImages(provider: LanguageProvider, model: string): boolean {
  const models = languageProviderOptions.find((option) => option.value === provider)?.models;
  const picked = models?.find((option) => option.id === model) ?? models?.[0];
  return picked?.readsImages ?? true;
}

/**
 * Which AI does one of the assistant's text tasks: Claude, OpenAI with the voice's key, or
 * DeepSeek with its own; each bills the shop's own account.
 */
export function LanguageTaskFields({
  task,
  settings,
  formData,
  isSaving,
  isKeyMissing,
  onFormChange,
}: LanguageTaskFieldsProps) {
  const fields = TASK_FIELDS[task];
  const provider = formData[fields.provider];
  const model = formData[fields.model];
  const keyStatus = () => {
    if (isKeyMissing(provider)) {
      return MISSING_KEYS[provider];
    }
    if (provider === 'claude') {
      return `Usa la clave de Claude, que termina en ${settings.keyHint ?? '…'}.`;
    }
    if (provider === 'openai') {
      return `Usa la clave de OpenAI, que termina en ${savedOpenAiKeyHint(settings) ?? '…'}.`;
    }
    return 'Usa la clave de DeepSeek de abajo.';
  };

  return (
    <FieldGroup>
      <LanguageTaskPicker
        id={`assistant-${task}`}
        title="Qué IA la hace"
        provider={provider}
        model={model}
        keyStatus={keyStatus()}
        isDisabled={isSaving}
        onChange={(nextProvider, nextModel) => {
          onFormChange({ ...formData, [fields.provider]: nextProvider, [fields.model]: nextModel });
        }}
      />
      {task === 'reception' && !readsImages(provider, model) ? (
        <Alert>
          <ImageOffIcon />
          <AlertDescription>
            <span>
              Este modelo no lee fotos. En la recepción le llega solo lo que se escribe o se dicta:
              las fotos se guardan en la orden, pero la IA no las ve.
            </span>
          </AlertDescription>
        </Alert>
      ) : null}
      {provider === 'deepseek' ? (
        <DeepSeekKeyField
          settings={settings}
          formData={formData}
          isSaving={isSaving}
          onFormChange={onFormChange}
        />
      ) : null}
    </FieldGroup>
  );
}
