'use client';

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  FieldLabel,
} from '@core/ui';
import { CheckIcon, PencilIcon } from 'lucide-react';
import { useState } from 'react';

import { isReceptionCompact } from '../order-reception';
import type { ServiceOrderStatus } from '../service-orders.types';

import { ReceptionDamageMap } from './reception-damage-map';
import { ReceptionFuelGauge } from './reception-fuel-gauge';
import { ReceptionSummary } from './reception-summary';
import { ReceptionWarningLights } from './reception-warning-lights';

import { describeAutosaveStatus, type AutosaveStatus, type IntakeFormData } from '@/shared';
import { DictatedTextarea } from '@/shared/components';
import type { ServiceOrderIntake, VehicleType, VoiceNote } from '@/types/entities';

interface OrderIntakeCardProps {
  orderStatus: ServiceOrderStatus;
  /** Draws the damage map's silhouette; a car while the vehicle loads. */
  vehicleType?: VehicleType | undefined;
  intake: ServiceOrderIntake | null;
  /** The voice note the vehicle was received with, while the shop keeps it. */
  voiceNote?: VoiceNote | null | undefined;
  form: IntakeFormData;
  status: AutosaveStatus;
  /** Missing when the person can't change the order: they read the record without editing. */
  onChange?: ((form: IntakeFormData) => void) | undefined;
  /** Saves what is waiting now: the person left a field or closed the editor. */
  onFlush: () => void;
  onRetry: () => void;
}

const savedAtFormat = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeStyle: 'short' });

function describeLastSave(intake: ServiceOrderIntake): string {
  const when = savedAtFormat.format(new Date(intake.updatedAt));
  return intake.updatedBy ? `Lo cargó ${intake.updatedBy.name}, ${when}.` : `Cargada ${when}.`;
}

/**
 * How the vehicle came in: fuel gauge, dashboard lights, damage marked on a car top view and
 * what was left inside. It saves as you go. Past reception it opens as a summary.
 */
export function OrderIntakeCard({
  orderStatus,
  vehicleType,
  intake,
  voiceNote,
  form,
  status,
  onChange,
  onFlush,
  onRetry,
}: OrderIntakeCardProps) {
  const [isEditing, setIsEditing] = useState(
    () => !isReceptionCompact(orderStatus, intake !== null)
  );
  const isShowingForm = isEditing && onChange !== undefined;
  const statusText = describeAutosaveStatus(status);

  const handleToggleEditing = () => {
    if (isEditing) {
      onFlush();
    }
    setIsEditing(!isEditing);
  };

  return (
    <Card data-editing={isShowingForm}>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="flex flex-col gap-1.5">
          <CardTitle className="flex items-center gap-2">
            Recepción
            {intake?.source === 'ai' ? <Badge variant="secondary">Dictada</Badge> : null}
          </CardTitle>
          <CardDescription>
            {intake
              ? describeLastSave(intake)
              : 'Cómo llegó el vehículo. Sirve ante cualquier reclamo y queda en su historial.'}
          </CardDescription>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {onChange ? (
            <Button variant="outline" onClick={handleToggleEditing}>
              {isEditing ? <CheckIcon /> : <PencilIcon />}
              {isEditing ? 'Listo' : 'Editar'}
            </Button>
          ) : null}
          {isShowingForm && statusText ? (
            <p
              role="status"
              className={
                status === 'error'
                  ? 'text-destructive flex items-center gap-1 text-sm'
                  : 'text-muted-foreground text-sm'
              }
            >
              {statusText}
              {status === 'error' ? (
                <Button variant="ghost" onClick={onRetry}>
                  Reintentar
                </Button>
              ) : null}
            </p>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-6" onBlur={isShowingForm ? onFlush : undefined}>
        {isShowingForm ? (
          <>
            <div className="grid gap-6 md:grid-cols-2">
              <Field>
                <FieldLabel>Combustible</FieldLabel>
                <ReceptionFuelGauge
                  idPrefix="order-intake"
                  level={form.fuelLevel}
                  onChange={(fuelLevel) => {
                    onChange({ ...form, fuelLevel });
                  }}
                />
              </Field>
              <Field>
                <FieldLabel>Testigos encendidos</FieldLabel>
                <ReceptionWarningLights
                  lights={form.warningLights}
                  onChange={(warningLights) => {
                    onChange({ ...form, warningLights });
                  }}
                />
              </Field>
            </div>
            <Field>
              <FieldLabel>Daños que ya tenía</FieldLabel>
              <ReceptionDamageMap
                idPrefix="order-intake"
                marks={form.damageZones}
                vehicleType={vehicleType}
                onChange={(damageZones) => {
                  onChange({ ...form, damageZones });
                }}
              />
            </Field>
            {form.priorDamage.trim() ? (
              <div>
                <p className="text-muted-foreground text-xs">Notas anteriores</p>
                <p className="text-sm whitespace-pre-line">{form.priorDamage}</p>
              </div>
            ) : null}
            <div className="grid gap-4 md:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="order-intake-belongings">Lo que deja el cliente</FieldLabel>
                <DictatedTextarea
                  id="order-intake-belongings"
                  rows={3}
                  value={form.belongings}
                  placeholder="Llave de rueda, silla de bebé…"
                  onChange={(value) => {
                    onChange({ ...form, belongings: value });
                  }}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="order-intake-observations">Observaciones</FieldLabel>
                <DictatedTextarea
                  id="order-intake-observations"
                  rows={3}
                  value={form.observations}
                  onChange={(value) => {
                    onChange({ ...form, observations: value });
                  }}
                />
              </Field>
            </div>
          </>
        ) : (
          <ReceptionSummary form={form} />
        )}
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
      </CardContent>
    </Card>
  );
}
