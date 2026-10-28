'use client';

import {
  Alert,
  AlertDescription,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  Input,
  Separator,
} from '@core/ui';
import { ImageOffIcon, SaveIcon, TriangleAlertIcon } from 'lucide-react';

import { languageProviderOptions, RECEPTION_USES, SUMMARY_USES } from '../shop-settings.constants';
import { savedOpenAiKeyHint, usesDeepSeek, type AssistantFormData } from '../shop-settings.types';

import { LanguageTaskPicker } from './language-task-picker';

import { FormActions } from '@/shared/components';
import type { AssistantSettings, LanguageProvider } from '@/types/entities';

interface LanguageModelsCardProps {
  settings: AssistantSettings;
  formData: AssistantFormData;
  isDirty: boolean;
  isSaving: boolean;
  isKeyMissing: (provider: LanguageProvider) => boolean;
  onFormChange: (formData: AssistantFormData) => void;
  onSave: () => void;
}

const MISSING_KEYS: Record<LanguageProvider, string> = {
  claude: 'Falta la clave de Claude: cargala en la sección Claude.',
  openai:
    'Falta la clave de OpenAI: cargala en la sección de voz y elegí OpenAI para dictar o leer.',
  deepseek: 'Falta la clave de DeepSeek: pegala abajo.',
};

/** Whether the picked model of the reception reads photos; unknown models are assumed to. */
function readsImages(provider: LanguageProvider, model: string): boolean {
  const models = languageProviderOptions.find((option) => option.value === provider)?.models;
  const picked = models?.find((option) => option.id === model) ?? models?.[0];
  return picked?.readsImages ?? true;
}

/**
 * Which AI does each of the assistant's text tasks: the reception and the dictations, and the
 * history summaries. Claude, OpenAI with the voice section's key, or DeepSeek with its own; each
 * bills the shop's own account.
 */
export function LanguageModelsCard({
  settings,
  formData,
  isDirty,
  isSaving,
  isKeyMissing,
  onFormChange,
  onSave,
}: LanguageModelsCardProps) {
  const openAiHint = savedOpenAiKeyHint(settings);
  const hasDeepSeek = usesDeepSeek(formData);
  const keyStatus = (provider: LanguageProvider) => {
    if (isKeyMissing(provider)) {
      return MISSING_KEYS[provider];
    }
    if (provider === 'claude') {
      return `Usa la clave de la sección Claude, que termina en ${settings.keyHint ?? '…'}.`;
    }
    if (provider === 'openai') {
      return `Usa la clave de OpenAI de la sección de voz, que termina en ${openAiHint ?? '…'}.`;
    }
    return 'Usa la clave de DeepSeek de abajo.';
  };
  const isMissingAKey =
    isKeyMissing(formData.receptionProvider) || isKeyMissing(formData.summaryProvider);

  return (
    <Card id="assistant-models">
      <CardHeader className="gap-2">
        <CardTitle>Qué IA hace cada tarea</CardTitle>
        <CardDescription>
          La recepción y los resúmenes pueden usar IAs distintas. Cada una cobra en la cuenta del
          taller con su clave.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <LanguageTaskPicker
            id="assistant-reception"
            title="Recepción y diagnóstico"
            uses={RECEPTION_USES}
            provider={formData.receptionProvider}
            model={formData.receptionModel}
            keyStatus={keyStatus(formData.receptionProvider)}
            isDisabled={isSaving}
            onChange={(receptionProvider, receptionModel) => {
              onFormChange({ ...formData, receptionProvider, receptionModel });
            }}
          />
          {readsImages(formData.receptionProvider, formData.receptionModel) ? null : (
            <Alert>
              <ImageOffIcon />
              <AlertDescription>
                <span>
                  Este modelo no lee fotos. En la recepción le llega solo lo que se escribe o se
                  dicta: las fotos se guardan en la orden, pero la IA no las ve.
                </span>
              </AlertDescription>
            </Alert>
          )}

          <Separator />
          <LanguageTaskPicker
            id="assistant-summary"
            title="Resúmenes del historial"
            uses={SUMMARY_USES}
            provider={formData.summaryProvider}
            model={formData.summaryModel}
            keyStatus={keyStatus(formData.summaryProvider)}
            isDisabled={isSaving}
            onChange={(summaryProvider, summaryModel) => {
              onFormChange({ ...formData, summaryProvider, summaryModel });
            }}
          />

          {hasDeepSeek ? (
            <>
              <Separator />
              <Field className="md:w-1/2">
                <FieldLabel htmlFor="assistant-deepseek-key">Clave de DeepSeek</FieldLabel>
                <Input
                  id="assistant-deepseek-key"
                  type="password"
                  autoComplete="off"
                  value={formData.deepseekKey}
                  placeholder={
                    settings.deepseek.isConfigured
                      ? `Termina en ${settings.deepseek.keyHint ?? '…'}; dejala vacía para mantenerla`
                      : 'sk-…'
                  }
                  disabled={isSaving}
                  onChange={(event) => {
                    onFormChange({ ...formData, deepseekKey: event.target.value });
                  }}
                />
                <FieldDescription>
                  La sacás de platform.deepseek.com, en API keys, con saldo cargado. Se guarda
                  cifrada.
                </FieldDescription>
              </Field>
              <Alert>
                <TriangleAlertIcon />
                <AlertDescription>
                  <span>
                    DeepSeek procesa en servidores de China todo lo que le llega para estas tareas:
                    lo que se escribe o se dicta, las fotos y los datos del vehículo y de su dueño.
                  </span>
                </AlertDescription>
              </Alert>
            </>
          ) : null}

          <FormActions>
            <Button onClick={onSave} disabled={!isDirty || isSaving || isMissingAKey}>
              <SaveIcon />
              {isSaving ? 'Guardando…' : 'Guardar modelos'}
            </Button>
          </FormActions>
        </FieldGroup>
      </CardContent>
    </Card>
  );
}
