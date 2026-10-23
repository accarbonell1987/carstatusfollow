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
  Separator,
  Spinner,
  Textarea,
} from '@core/ui';
import { PlayIcon, SaveIcon } from 'lucide-react';

import type { AssistantFormData } from '../shop-settings.types';

import { SpeechFields } from './speech-fields';
import { TranscriptionFields } from './transcription-fields';

import { MAX_INTAKE_TEXT_LENGTH, type VoiceRecorderControls } from '@/shared';
import { FormActions, ProposalItems } from '@/shared/components';
import type { AssistantSettings, IntakeProposal } from '@/types/entities';

interface AssistantCardProps {
  settings: AssistantSettings;
  formData: AssistantFormData;
  isDirty: boolean;
  isSaving: boolean;
  currency: string;
  /** Missing for anyone but the owner: they see whether it is on, nothing else. */
  onFormChange?: ((formData: AssistantFormData) => void) | undefined;
  onSave: () => void;
  onRemoveKey: () => void;
  sample: string;
  onSampleChange: (sample: string) => void;
  trial: IntakeProposal | null;
  isTrying: boolean;
  onTry: () => void;
  voiceSample: VoiceRecorderControls;
  heard: string | null;
  isTranscribing: boolean;
  onTryTranscription: () => void;
  canTrySpeech: boolean;
  isLoadingVoice: boolean;
  onTrySpeech: () => void;
}

/**
 * The reception assistant: the shop's own Claude key, what the owner tells it about how the
 * shop works, and a try with a sample reception before anyone uses it at the counter.
 */
export function AssistantCard({
  settings,
  formData,
  isDirty,
  isSaving,
  currency,
  onFormChange,
  onSave,
  onRemoveKey,
  sample,
  onSampleChange,
  trial,
  isTrying,
  onTry,
  voiceSample,
  heard,
  isTranscribing,
  onTryTranscription,
  canTrySpeech,
  isLoadingVoice,
  onTrySpeech,
}: AssistantCardProps) {
  const isOwner = Boolean(onFormChange);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Asistente de recepción</CardTitle>
        <CardDescription>
          Arma la orden con lo que escribís o dictás y las fotos del vehículo. Usa Claude con la
          clave del taller, así que el uso lo paga el taller en su cuenta de Anthropic.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>
              {settings.isConfigured
                ? `Clave cargada (termina en ${settings.keyHint ?? '…'}).`
                : isOwner
                  ? 'Sin clave: el asistente está apagado.'
                  : 'Sin clave: el dueño la carga acá para prender el asistente.'}
            </span>
            {isOwner && settings.isConfigured ? (
              <Button variant="outline" size="sm" onClick={onRemoveKey} disabled={isSaving}>
                Quitar clave
              </Button>
            ) : null}
          </div>
          {isOwner ? (
            <>
              <Field>
                <FieldLabel htmlFor="assistant-key">Clave de Claude</FieldLabel>
                <Input
                  id="assistant-key"
                  type="password"
                  autoComplete="off"
                  value={formData.apiKey}
                  placeholder={
                    settings.isConfigured ? 'Dejala vacía para mantener la actual' : 'sk-ant-…'
                  }
                  disabled={isSaving}
                  onChange={(event) => {
                    onFormChange?.({ ...formData, apiKey: event.target.value });
                  }}
                />
                <FieldDescription>
                  La sacás de console.anthropic.com, en API Keys. Se guarda cifrada y nadie la puede
                  volver a ver.
                </FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="assistant-instructions">Instrucciones del taller</FieldLabel>
                <Textarea
                  id="assistant-instructions"
                  rows={4}
                  value={formData.instructions}
                  placeholder="Ej.: Si piden service, sumá revisión de frenos. A los clientes de flota no les cobramos diagnóstico."
                  disabled={isSaving}
                  onChange={(event) => {
                    onFormChange?.({ ...formData, instructions: event.target.value });
                  }}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="assistant-vocabulary">Palabras del taller</FieldLabel>
                <Textarea
                  id="assistant-vocabulary"
                  rows={3}
                  value={formData.vocabulary}
                  placeholder="Ej.: chapería = carrocería; tren delantero = suspensión delantera"
                  disabled={isSaving}
                  onChange={(event) => {
                    onFormChange?.({ ...formData, vocabulary: event.target.value });
                  }}
                />
                <FieldDescription>
                  Los servicios, repuestos y plantillas del taller los conoce solo. Estas palabras
                  también ayudan a pasar las notas de voz a texto.
                </FieldDescription>
              </Field>
              <TranscriptionFields
                settings={settings.transcription}
                formData={formData}
                isSaving={isSaving}
                onFormChange={(next) => {
                  onFormChange?.(next);
                }}
                voiceSample={voiceSample}
                heard={heard}
                isTranscribing={isTranscribing}
                onTryTranscription={onTryTranscription}
              />
              <SpeechFields
                settings={settings.speech}
                hasOpenAiTranscriptionKey={
                  settings.transcription.provider === 'openai' &&
                  settings.transcription.isConfigured
                }
                formData={formData}
                isSaving={isSaving}
                onFormChange={(next) => {
                  onFormChange?.(next);
                }}
                canTry={canTrySpeech}
                isLoadingVoice={isLoadingVoice}
                onTry={onTrySpeech}
              />
              <FormActions>
                <Button onClick={onSave} disabled={!isDirty || isSaving}>
                  <SaveIcon />
                  {isSaving ? 'Guardando…' : 'Guardar asistente'}
                </Button>
              </FormActions>
            </>
          ) : null}
          {isOwner && settings.isConfigured ? (
            <>
              <Separator />
              <Field>
                <FieldLabel htmlFor="assistant-sample">
                  Probar con una recepción de ejemplo
                </FieldLabel>
                <Textarea
                  id="assistant-sample"
                  rows={3}
                  maxLength={MAX_INTAKE_TEXT_LENGTH}
                  value={sample}
                  placeholder="Ej.: Hilux blanca ABC123, pide cambio de aceite y filtro, tiene un raspón en la puerta"
                  disabled={isTrying}
                  onChange={(event) => {
                    onSampleChange(event.target.value);
                  }}
                />
                <FieldDescription>
                  Te muestra lo que propondría, sin abrir nada. Usa la clave del taller.
                </FieldDescription>
              </Field>
              <FormActions>
                <Button
                  variant="outline"
                  onClick={onTry}
                  disabled={isTrying || sample.trim() === ''}
                >
                  {isTrying ? <Spinner /> : <PlayIcon />}
                  {isTrying ? 'Probando…' : 'Probar'}
                </Button>
              </FormActions>
              {trial ? <TrialResult trial={trial} currency={currency} /> : null}
            </>
          ) : null}
        </FieldGroup>
      </CardContent>
    </Card>
  );
}

function TrialResult({ trial, currency }: { trial: IntakeProposal; currency: string }) {
  return (
    <div className="bg-muted/50 flex flex-col gap-3 rounded-md p-4 text-sm">
      <p>
        <span className="font-medium">Pedido del cliente: </span>
        {trial.complaint ?? 'no lo entendió'}
      </p>
      <ProposalItems items={trial.items} currency={currency} />
      {trial.questions.length > 0 ? (
        <div>
          <p className="font-medium">Preguntaría:</p>
          <ul className="list-disc pl-5">
            {trial.questions.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
