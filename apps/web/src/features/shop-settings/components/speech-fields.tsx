'use client';

import {
  Button,
  Field,
  FieldDescription,
  FieldLabel,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Spinner,
} from '@core/ui';
import { Volume2Icon } from 'lucide-react';

import type { AssistantFormData } from '../shop-settings.types';

import { OPENAI_VOICES, speechProviderOptions } from '@/shared';
import type { SpeechProvider, SpeechSettings } from '@/types/entities';

interface SpeechFieldsProps {
  settings: SpeechSettings;
  /** Voice notes already use OpenAI with a key: the same key can speak. */
  hasOpenAiTranscriptionKey: boolean;
  formData: AssistantFormData;
  isSaving: boolean;
  onFormChange: (formData: AssistantFormData) => void;
  canTry: boolean;
  isLoadingVoice: boolean;
  onTry: () => void;
}

/**
 * Who reads history summaries aloud: the phone's own voice, free, or OpenAI with the shop's
 * key, which sounds the same on every phone.
 */
export function SpeechFields({
  settings,
  hasOpenAiTranscriptionKey,
  formData,
  isSaving,
  onFormChange,
  canTry,
  isLoadingVoice,
  onTry,
}: SpeechFieldsProps) {
  const provider = formData.speechProvider;
  const isSaved = provider === settings.provider && !isSaving;
  const sharesKey = provider === 'openai' && hasOpenAiTranscriptionKey;

  return (
    <>
      <Separator />
      <Field>
        <FieldLabel htmlFor="assistant-speech">Voz para escuchar resúmenes</FieldLabel>
        <Select
          value={provider}
          disabled={isSaving}
          onValueChange={(value) => {
            onFormChange({
              ...formData,
              speechProvider: value as SpeechProvider,
              speechKey: '',
              speechVoice: value === settings.provider ? (settings.voice ?? '') : '',
            });
          }}
        >
          <SelectTrigger id="assistant-speech">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {speechProviderOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldDescription>
          {provider === 'browser'
            ? 'Lee el resumen con la voz del celular. Cómo suena depende de cada teléfono.'
            : 'Una voz natural, igual en todos los teléfonos. Cada resumen se lee una vez y queda guardado; lo paga el taller con su clave.'}
        </FieldDescription>
      </Field>
      {provider === 'openai' ? (
        <>
          <Field>
            <FieldLabel htmlFor="assistant-speech-key">Clave de OpenAI</FieldLabel>
            <Input
              id="assistant-speech-key"
              type="password"
              autoComplete="off"
              value={formData.speechKey}
              placeholder={
                settings.keyHint && provider === settings.provider
                  ? `Termina en ${settings.keyHint}; dejala vacía para mantenerla`
                  : sharesKey
                    ? 'Vacía usa la de las notas de voz'
                    : 'Pegá la clave'
              }
              disabled={isSaving}
              onChange={(event) => {
                onFormChange({ ...formData, speechKey: event.target.value });
              }}
            />
            <FieldDescription>
              {sharesKey
                ? 'Si es la misma cuenta que las notas de voz, no hace falta pegarla de nuevo.'
                : 'La sacás de platform.openai.com, en API keys. Se guarda cifrada.'}
            </FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="assistant-speech-voice">Voz</FieldLabel>
            <Select
              value={formData.speechVoice || OPENAI_VOICES[0]}
              disabled={isSaving}
              onValueChange={(value) => {
                onFormChange({ ...formData, speechVoice: value });
              }}
            >
              <SelectTrigger id="assistant-speech-voice">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {OPENAI_VOICES.map((voice) => (
                  <SelectItem key={voice} value={voice}>
                    {voice}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </>
      ) : null}
      {isSaved && canTry ? (
        <div>
          <Button type="button" variant="outline" disabled={isLoadingVoice} onClick={onTry}>
            {isLoadingVoice ? <Spinner /> : <Volume2Icon />}
            Probar la voz
          </Button>
        </div>
      ) : null}
    </>
  );
}
