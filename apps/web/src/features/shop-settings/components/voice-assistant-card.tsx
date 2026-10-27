'use client';

import {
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
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Spinner,
} from '@core/ui';
import { SaveIcon, Volume2Icon } from 'lucide-react';

import { savedOpenAiKeyHint, type AssistantFormData } from '../shop-settings.types';

import { AssistantUses } from './assistant-uses';

import {
  OPENAI_VOICES,
  transcriptionProviderOptions,
  type VoiceRecorderControls,
} from '@/shared';
import { FormActions, VoiceNoteRecorder } from '@/shared/components';
import type { AssistantSettings, SpeechProvider, TranscriptionProvider } from '@/types/entities';

interface VoiceAssistantCardProps {
  settings: AssistantSettings;
  formData: AssistantFormData;
  isDirty: boolean;
  isSaving: boolean;
  /** The key the section still needs before it can be saved. */
  missingKey: 'openai' | 'deepgram' | null;
  onFormChange: (formData: AssistantFormData) => void;
  onSave: () => void;
  voiceSample: VoiceRecorderControls;
  heard: string | null;
  isTranscribing: boolean;
  onTryTranscription: () => void;
  canTrySpeech: boolean;
  isLoadingVoice: boolean;
  onTrySpeech: () => void;
}

const VOICE_USES = [
  'Todos los micrófonos del taller',
  'Notas de voz de la recepción',
  'Escuchar el resumen del historial',
];

const OPENAI_DICTATION_MODEL =
  transcriptionProviderOptions.find((option) => option.value === 'openai')?.defaultModel ?? '';

interface ChoiceOption<T extends string> {
  value: T;
  title: string;
  description: string;
}

const dictationChoices: ChoiceOption<TranscriptionProvider>[] = [
  {
    value: 'openai',
    title: 'OpenAI · recomendado',
    description:
      'Anda en cualquier navegador (también Brave y Dia) y en cualquier celular. El texto aparece mientras hablás y suma Grabar nota de voz en la recepción, que queda 90 días en la orden.',
  },
  {
    value: 'browser',
    title: 'El navegador · gratis',
    description:
      'Solo en Chrome, Edge y Safari. No anda en Brave ni Dia, y en algunas computadoras falla. No guarda audio.',
  },
];

/** A shop that already dictates with Deepgram keeps it; the menu no longer offers it. */
const deepgramChoice: ChoiceOption<TranscriptionProvider> = {
  value: 'deepgram',
  title: 'Deepgram',
  description: 'El proveedor que eligió el taller antes. Sigue andando con su clave.',
};

const speechChoices: ChoiceOption<SpeechProvider>[] = [
  {
    value: 'openai',
    title: 'OpenAI',
    description:
      'Una voz natural, igual en todos los teléfonos. Cada resumen se lee una vez y queda guardado.',
  },
  {
    value: 'browser',
    title: 'La voz del celular · gratis',
    description: 'Cómo suena depende de cada teléfono.',
  },
];

/** One option of a choice: a radio and its explanation in a box the whole box selects. */
function ChoiceGroup<T extends string>({
  id,
  label,
  value,
  options,
  isDisabled,
  onChange,
}: {
  id: string;
  label: string;
  value: T;
  options: readonly ChoiceOption<T>[];
  isDisabled: boolean;
  onChange: (value: T) => void;
}) {
  return (
    <RadioGroup
      aria-label={label}
      value={value}
      disabled={isDisabled}
      onValueChange={(next) => {
        onChange(next as T);
      }}
      className="grid gap-3 md:grid-cols-2"
    >
      {options.map((option) => (
        <label
          key={option.value}
          htmlFor={`${id}-${option.value}`}
          className="has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:ring-primary flex cursor-pointer items-start gap-3 rounded-lg border p-4 has-[[data-state=checked]]:ring-1"
        >
          <RadioGroupItem id={`${id}-${option.value}`} value={option.value} className="mt-0.5" />
          <span className="flex flex-col gap-1">
            <span className="text-sm font-medium">{option.title}</span>
            <span className="text-muted-foreground text-sm">{option.description}</span>
          </span>
        </label>
      ))}
    </RadioGroup>
  );
}

/**
 * The voice: who turns what is dictated into text and who reads summaries aloud. One OpenAI
 * key serves both, with the cheap dictation model; the phone's own voice is the free choice.
 */
export function VoiceAssistantCard({
  settings,
  formData,
  isDirty,
  isSaving,
  missingKey,
  onFormChange,
  onSave,
  voiceSample,
  heard,
  isTranscribing,
  onTryTranscription,
  canTrySpeech,
  isLoadingVoice,
  onTrySpeech,
}: VoiceAssistantCardProps) {
  const dictation = formData.transcriptionProvider;
  const keyHint = savedOpenAiKeyHint(settings);
  const usesOpenAi = dictation === 'openai' || formData.speechProvider === 'openai';
  const canTryDictation =
    dictation !== 'browser' &&
    dictation === settings.transcription.provider &&
    settings.transcription.isConfigured;
  const canTryVoice = formData.speechProvider === settings.speech.provider && canTrySpeech;
  const dictationOptions =
    settings.transcription.provider === 'deepgram'
      ? [...dictationChoices, deepgramChoice]
      : dictationChoices;

  return (
    <Card id="assistant-voice">
      <CardHeader className="gap-2">
        <CardTitle>OpenAI · la voz</CardTitle>
        <CardDescription>
          Pasa a texto todo lo que se dicta en el taller, en cualquier navegador y celular, y lee
          los resúmenes en voz alta. Una sola clave para las dos cosas; el uso lo paga el taller
          en su cuenta de OpenAI.
        </CardDescription>
        <AssistantUses uses={VOICE_USES} />
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <div className="grid gap-6 md:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="assistant-openai-key">Clave de OpenAI</FieldLabel>
              <Input
                id="assistant-openai-key"
                type="password"
                autoComplete="off"
                value={formData.openAiKey}
                placeholder={
                  keyHint ? `Termina en ${keyHint}; dejala vacía para mantenerla` : 'sk-…'
                }
                disabled={isSaving || !usesOpenAi}
                onChange={(event) => {
                  onFormChange({ ...formData, openAiKey: event.target.value });
                }}
              />
              <FieldDescription>
                {missingKey === 'openai'
                  ? 'Pegá la clave para guardar: la sacás de platform.openai.com, en API keys.'
                  : usesOpenAi
                    ? 'La sacás de platform.openai.com, en API keys, con saldo cargado. Se guarda cifrada.'
                    : 'Elegí OpenAI para dictar o para la voz y pegá acá su clave.'}
              </FieldDescription>
            </Field>
            <Field>
              <FieldLabel>Modelo para dictar</FieldLabel>
              <div className="bg-muted flex h-9 items-center justify-between gap-2 rounded-md px-3 text-sm">
                <span>{OPENAI_DICTATION_MODEL}</span>
                <span className="text-muted-foreground text-xs">≈ US$ 0,003 por minuto</span>
              </div>
              <FieldDescription>
                El más barato, y alcanza para el taller. Una recepción dictada cuesta alrededor de
                un centavo de dólar.
              </FieldDescription>
            </Field>
          </div>

          <Separator />
          <Field>
            <FieldLabel>Dictado</FieldLabel>
            <ChoiceGroup
              id="assistant-dictation"
              label="Quién pasa la voz a texto"
              value={dictation}
              options={dictationOptions}
              isDisabled={isSaving}
              onChange={(transcriptionProvider) => {
                onFormChange({ ...formData, transcriptionProvider });
              }}
            />
          </Field>
          {dictation === 'deepgram' ? (
            <Field>
              <FieldLabel htmlFor="assistant-deepgram-key">Clave de Deepgram</FieldLabel>
              <Input
                id="assistant-deepgram-key"
                type="password"
                autoComplete="off"
                value={formData.deepgramKey}
                placeholder={
                  settings.transcription.provider === 'deepgram' &&
                  settings.transcription.isConfigured
                    ? `Termina en ${settings.transcription.keyHint ?? '…'}; dejala vacía para mantenerla`
                    : 'Pegá la clave'
                }
                disabled={isSaving}
                onChange={(event) => {
                  onFormChange({ ...formData, deepgramKey: event.target.value });
                }}
              />
              <FieldDescription>
                La sacás de console.deepgram.com, en API Keys. Se guarda cifrada.
              </FieldDescription>
            </Field>
          ) : null}
          {canTryDictation ? (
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

          <Separator />
          <Field>
            <FieldLabel>Voz para escuchar resúmenes</FieldLabel>
            <ChoiceGroup
              id="assistant-speech"
              label="Qué voz lee los resúmenes"
              value={formData.speechProvider}
              options={speechChoices}
              isDisabled={isSaving}
              onChange={(speechProvider) => {
                onFormChange({ ...formData, speechProvider });
              }}
            />
          </Field>
          <div className="flex flex-wrap items-end gap-3">
            {formData.speechProvider === 'openai' ? (
              <Field className="w-60">
                <FieldLabel htmlFor="assistant-speech-voice">Voz</FieldLabel>
                <Select
                  value={formData.speechVoice || OPENAI_VOICES[0]}
                  disabled={isSaving}
                  onValueChange={(speechVoice) => {
                    onFormChange({ ...formData, speechVoice });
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
            ) : null}
            {canTryVoice && !isSaving ? (
              <Button
                type="button"
                variant="outline"
                disabled={isLoadingVoice}
                onClick={onTrySpeech}
              >
                {isLoadingVoice ? <Spinner /> : <Volume2Icon />}
                Probar la voz
              </Button>
            ) : null}
          </div>

          <FormActions>
            <Button onClick={onSave} disabled={!isDirty || isSaving || missingKey !== null}>
              <SaveIcon />
              {isSaving ? 'Guardando…' : 'Guardar voz'}
            </Button>
          </FormActions>
        </FieldGroup>
      </CardContent>
    </Card>
  );
}
