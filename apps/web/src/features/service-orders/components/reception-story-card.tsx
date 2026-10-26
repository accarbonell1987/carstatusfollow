'use client';

import { Alert, AlertDescription, Button, Card, CardContent, Spinner } from '@core/ui';
import { SparklesIcon } from 'lucide-react';
import Link from 'next/link';

import { MAX_INTAKE_TEXT_LENGTH, routes, type VoiceRecorderControls } from '@/shared';
import { DictatedTextarea, PhotoPickerButton, VoiceNoteRecorder } from '@/shared/components';

interface ReceptionStoryCardProps {
  story: string;
  /** Null while the assistant's settings load. */
  isConfigured: boolean | null;
  /** The owner loads the key; anyone else is told to ask them. */
  canConfigure: boolean;
  /** The shop has a transcription provider: the person records a voice note. */
  canRecord: boolean;
  recorder: VoiceRecorderControls;
  photoCount: number;
  canAddPhotos: boolean;
  isDrafting: boolean;
  canDraft: boolean;
  onStoryChange: (story: string) => void;
  onAddPhotos: (files: File[]) => void;
  onComplete: () => void;
}

/**
 * The first box: the whole story in one go, dictated or written, and the assistant fills the
 * boxes below for the person to check. Without the assistant it is still a place to dictate.
 */
export function ReceptionStoryCard({
  story,
  isConfigured,
  canConfigure,
  canRecord,
  recorder,
  photoCount,
  canAddPhotos,
  isDrafting,
  canDraft,
  onStoryChange,
  onAddPhotos,
  onComplete,
}: ReceptionStoryCardProps) {
  return (
    <Card className="border-primary/35">
      <CardContent className="flex flex-col gap-3 pt-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <SparklesIcon className="text-primary size-4" />
            Contá qué pasa con el vehículo
          </h2>
          <p className="text-muted-foreground text-xs">
            Dictá o escribí todo de una vez. La IA llena las cajas de abajo y vos corregís.
          </p>
        </div>
        {canRecord ? (
          <VoiceNoteRecorder
            isSupported={recorder.isSupported}
            state={recorder.state}
            seconds={recorder.seconds}
            maxSeconds={recorder.maxSeconds}
            url={recorder.url}
            isDisabled={isDrafting}
            onStart={() => {
              void recorder.start();
            }}
            onStop={recorder.stop}
            onClear={recorder.clear}
          />
        ) : null}
        <DictatedTextarea
          id="reception-story"
          profile="intake"
          aria-label="Qué pasa con el vehículo"
          rows={4}
          maxLength={MAX_INTAKE_TEXT_LENGTH}
          value={story}
          disabled={isDrafting}
          placeholder="Ej.: Corolla gris de María, ABC 123, 84.300 km, medio tanque. Hace ruido al frenar. Luz de aceite prendida, rayón en el paragolpes. Deja la llave."
          onChange={onStoryChange}
        />
        {isConfigured === false ? (
          <Alert>
            <AlertDescription>
              {canConfigure ? (
                <>
                  Para que la IA llene las cajas, cargá la clave de Claude del taller en{' '}
                  <Link href={routes.shopSettingsSection('assistant')} className="underline">
                    Taller → Asistente
                  </Link>
                  . Mientras tanto, completalas a mano.
                </>
              ) : (
                'La IA todavía no está prendida: el dueño tiene que cargar la clave de Claude en Taller → Asistente. Completá las cajas a mano.'
              )}
            </AlertDescription>
          </Alert>
        ) : null}
        <div className="flex flex-wrap items-center justify-end gap-2">
          {photoCount > 0 ? (
            <span className="text-muted-foreground mr-auto text-xs">
              {photoCount === 1 ? '1 foto adjunta' : `${String(photoCount)} fotos adjuntas`}
            </span>
          ) : null}
          {canAddPhotos ? (
            <PhotoPickerButton
              label="Adjuntar fotos"
              isDisabled={isDrafting}
              onPick={onAddPhotos}
            />
          ) : null}
          <Button type="button" disabled={!canDraft} onClick={onComplete}>
            {isDrafting ? <Spinner /> : <SparklesIcon />}
            {isDrafting ? 'Completando…' : 'Completar con IA'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
