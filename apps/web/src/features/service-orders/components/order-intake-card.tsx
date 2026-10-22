'use client';

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FieldGroup,
} from '@core/ui';

import type { IntakeFormData } from '@/shared';
import { FormActions, IntakeFields } from '@/shared/components';
import type { ServiceOrderIntake, VoiceNote } from '@/types/entities';

interface OrderIntakeCardProps {
  intake: ServiceOrderIntake | null;
  /** The voice note the vehicle was received with, while the shop keeps it. */
  voiceNote?: VoiceNote | null | undefined;
  form: IntakeFormData;
  isDirty: boolean;
  isSaving: boolean;
  /** Missing when the person can't change the order: they read the record without editing. */
  onChange?: ((form: IntakeFormData) => void) | undefined;
  onSave: () => void;
}

const savedAtFormat = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeStyle: 'short' });

function describeLastSave(intake: ServiceOrderIntake): string {
  const when = savedAtFormat.format(new Date(intake.updatedAt));
  return intake.updatedBy ? `Lo cargó ${intake.updatedBy.name}, ${when}.` : `Cargada ${when}.`;
}

/** How the vehicle came in: fuel, lights on, damage it already had and what was left inside. */
export function OrderIntakeCard({
  intake,
  voiceNote,
  form,
  isDirty,
  isSaving,
  onChange,
  onSave,
}: OrderIntakeCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Recepción
          {intake?.source === 'ai' ? <Badge variant="secondary">Dictada</Badge> : null}
        </CardTitle>
        <CardDescription>
          {intake
            ? describeLastSave(intake)
            : 'Cómo llegó el vehículo. Sirve ante cualquier reclamo y queda en su historial.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <IntakeFields
            idPrefix="order-intake"
            formData={form}
            isDisabled={!onChange || isSaving}
            onChange={(next) => {
              onChange?.(next);
            }}
          />
          {intake?.transcript ? (
            <p className="text-muted-foreground text-sm whitespace-pre-line">
              Lo que se dictó: “{intake.transcript}”
            </p>
          ) : null}
          {voiceNote ? (
            <audio controls preload="none" src={voiceNote.url} className="w-full">
              <track kind="captions" />
            </audio>
          ) : null}
          {onChange ? (
            <FormActions>
              <Button onClick={onSave} disabled={!isDirty || isSaving}>
                {isSaving ? 'Guardando…' : 'Guardar recepción'}
              </Button>
            </FormActions>
          ) : null}
        </FieldGroup>
      </CardContent>
    </Card>
  );
}
