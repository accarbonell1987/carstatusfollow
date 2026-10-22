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

import type { AssistantFormData } from '../shop-settings.types';

import { transcriptionProviderOptions, type VoiceRecorderControls } from '@/shared';
import { VoiceNoteRecorder } from '@/shared/components';
import type { TranscriptionProvider, TranscriptionSettings } from '@/types/entities';

interface TranscriptionFieldsProps {
  settings: TranscriptionSettings;
  formData: AssistantFormData;
  isSaving: boolean;
  onFormChange: (formData: AssistantFormData) => void;
  voiceSample: VoiceRecorderControls;
  heard: string | null;
  isTranscribing: boolean;
  onTryTranscription: () => void;
}

const keyHelp: Record<Exclude<TranscriptionProvider, 'browser'>, string> = {
  openai: 'La sacás de platform.openai.com, en API keys.',
  deepgram: 'La sacás de console.deepgram.com, en API Keys.',
};

/**
 * Who turns voice notes into text: the phone's own dictation, free, or a provider the shop
 * pays with its own key, which also keeps the audio to listen to again from the order.
 */
export function TranscriptionFields({
  settings,
  formData,
  isSaving,
  onFormChange,
  voiceSample,
  heard,
  isTranscribing,
  onTryTranscription,
}: TranscriptionFieldsProps) {
  const provider = formData.transcriptionProvider;
  const option = transcriptionProviderOptions.find((candidate) => candidate.value === provider);
  const isSavedProvider = provider === settings.provider;
  const canTry = isSavedProvider && settings.isConfigured;

  return (
    <>
      <Separator />
      <Field>
        <FieldLabel htmlFor="assistant-transcription">Notas de voz</FieldLabel>
        <Select
          value={provider}
          disabled={isSaving}
          onValueChange={(value) => {
            onFormChange({
              ...formData,
              transcriptionProvider: value as TranscriptionProvider,
              transcriptionKey: '',
              transcriptionModel: value === settings.provider ? (settings.model ?? '') : '',
            });
          }}
        >
          <SelectTrigger id="assistant-transcription">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {transcriptionProviderOptions.map((candidate) => (
              <SelectItem key={candidate.value} value={candidate.value}>
                {candidate.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldDescription>
          {provider === 'browser'
            ? 'Se dicta con el micrófono del celular o del navegador. No se guarda el audio.'
            : 'Se graba una nota de voz, el proveedor la pasa a texto con las palabras del taller y el audio queda 90 días en la orden. Lo paga el taller con su clave.'}
        </FieldDescription>
      </Field>
      {provider === 'browser' ? null : (
        <>
          <Field>
            <FieldLabel htmlFor="assistant-transcription-key">
              Clave de {option?.label ?? provider}
            </FieldLabel>
            <Input
              id="assistant-transcription-key"
              type="password"
              autoComplete="off"
              value={formData.transcriptionKey}
              placeholder={
                isSavedProvider && settings.isConfigured
                  ? `Termina en ${settings.keyHint ?? '…'}; dejala vacía para mantenerla`
                  : 'Pegá la clave'
              }
              disabled={isSaving}
              onChange={(event) => {
                onFormChange({ ...formData, transcriptionKey: event.target.value });
              }}
            />
            <FieldDescription>{keyHelp[provider]} Se guarda cifrada.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="assistant-transcription-model">Modelo (opcional)</FieldLabel>
            <Input
              id="assistant-transcription-model"
              value={formData.transcriptionModel}
              placeholder={option?.defaultModel ?? ''}
              disabled={isSaving}
              onChange={(event) => {
                onFormChange({ ...formData, transcriptionModel: event.target.value });
              }}
            />
            <FieldDescription>
              Vacío usa {option?.defaultModel ?? 'el de siempre'}.
            </FieldDescription>
          </Field>
          {canTry ? (
            <Field>
              <FieldLabel>Probar el dictado</FieldLabel>
              <VoiceNoteRecorder
                isSupported={voiceSample.isSupported}
                state={voiceSample.state}
                seconds={voiceSample.seconds}
                maxSeconds={voiceSample.maxSeconds}
                url={voiceSample.url}
                isDisabled={isTranscribing}
                label="Grabar una frase"
                onStart={() => {
                  void voiceSample.start();
                }}
                onStop={voiceSample.stop}
                onClear={voiceSample.clear}
              />
              {voiceSample.state === 'recorded' ? (
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isTranscribing}
                    onClick={onTryTranscription}
                  >
                    {isTranscribing ? <Spinner /> : null}
                    {isTranscribing ? 'Pasando a texto…' : 'Pasar a texto'}
                  </Button>
                </div>
              ) : null}
              {heard === null ? (
                <FieldDescription>
                  Decí algo con las palabras del taller y fijate cómo lo escribe.
                </FieldDescription>
              ) : (
                <p className="bg-muted/50 rounded-md p-3 text-sm">
                  {heard === '' ? 'No se escuchó nada.' : `“${heard}”`}
                </p>
              )}
            </Field>
          ) : null}
        </>
      )}
    </>
  );
}
