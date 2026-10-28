'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@core/ui';

import type { OpenOrderFormData } from '../service-orders.types';

import { ReceptionDamageMap } from './reception-damage-map';
import { ReceptionFuelGauge } from './reception-fuel-gauge';
import { ReceptionWarningLights } from './reception-warning-lights';

import { fuelLevelLabels, type IntakeFormData } from '@/shared';
import { DictatedTextarea, NumberInput } from '@/shared/components';
import type { VehicleType } from '@/types/entities';

interface ReceptionBoxesProps {
  form: OpenOrderFormData;
  odometerError?: string | undefined;
  /** The odometer the vehicle had last time, to catch a typo; null without a vehicle. */
  lastOdometer: number | null;
  /** Draws the damage map's silhouette; a car until a vehicle is picked. */
  vehicleType: VehicleType | null;
  isDisabled: boolean;
  onChange: (form: OpenOrderFormData) => void;
}

const kmFormat = new Intl.NumberFormat('es-AR');

/**
 * The boxes of the reception, one per thing to check at the counter: what the customer asks
 * and the odometer, fuel, dashboard lights, damage it already had, and what it leaves inside.
 */
export function ReceptionBoxes({
  form,
  odometerError,
  lastOdometer,
  vehicleType,
  isDisabled,
  onChange,
}: ReceptionBoxesProps) {
  const { intake } = form;
  const lightsOn = intake.warningLights.length;
  const changeIntake = (next: IntakeFormData) => {
    onChange({ ...form, intake: next });
  };

  return (
    <>
      <Card>
        <CardContent className="grid gap-4 pt-6 md:grid-cols-[minmax(0,1fr)_14rem]">
          <Field>
            <FieldLabel htmlFor="reception-complaint">Qué pide el cliente</FieldLabel>
            <DictatedTextarea
              id="reception-complaint"
              profile="intake"
              rows={3}
              value={form.complaint}
              disabled={isDisabled}
              placeholder="Ruido al frenar, service de los 50.000…"
              onChange={(complaint) => {
                onChange({ ...form, complaint });
              }}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="reception-odometer" required>
              Kilometraje
            </FieldLabel>
            <NumberInput
              id="reception-odometer"
              aria-invalid={!!odometerError}
              value={form.odometerIn}
              suffix="km"
              disabled={isDisabled}
              onChange={(odometerIn) => {
                onChange({ ...form, odometerIn });
              }}
            />
            <FieldDescription>Máximo 99.999.999 km.</FieldDescription>
            <FieldError>{odometerError}</FieldError>
            {lastOdometer === null ? null : (
              <FieldDescription>
                Último registrado: {kmFormat.format(lastOdometer)} km
              </FieldDescription>
            )}
          </Field>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
            <CardTitle className="text-base">Combustible</CardTitle>
            <span className="text-primary text-sm font-semibold">
              {intake.fuelLevel ? fuelLevelLabels[intake.fuelLevel] : 'Sin cargar'}
            </span>
          </CardHeader>
          <CardContent>
            <ReceptionFuelGauge
              idPrefix="reception"
              level={intake.fuelLevel}
              onChange={
                isDisabled
                  ? undefined
                  : (fuelLevel) => {
                      changeIntake({ ...intake, fuelLevel });
                    }
              }
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
            <CardTitle className="text-base">Testigos encendidos</CardTitle>
            <span className="text-muted-foreground text-sm">
              {lightsOn === 0
                ? 'Ninguno'
                : `${String(lightsOn)} ${lightsOn === 1 ? 'encendido' : 'encendidos'}`}
            </span>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <ReceptionWarningLights
              lights={intake.warningLights}
              onChange={
                isDisabled
                  ? undefined
                  : (warningLights) => {
                      changeIntake({ ...intake, warningLights });
                    }
              }
            />
            <p className="text-muted-foreground text-xs">
              Rojo: el vehículo no debería andar así. Ámbar: hay que revisarlo.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Daños que ya tenía</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <ReceptionDamageMap
            idPrefix="reception"
            marks={intake.damageZones}
            vehicleType={vehicleType}
            onChange={
              isDisabled
                ? undefined
                : (damageZones) => {
                    changeIntake({ ...intake, damageZones });
                  }
            }
          />
          {intake.priorDamage.trim() ? (
            <p className="text-muted-foreground text-sm whitespace-pre-line">
              La IA anotó: {intake.priorDamage}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="grid gap-4 pt-6 md:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="reception-belongings">Lo que deja el cliente</FieldLabel>
            <DictatedTextarea
              id="reception-belongings"
              profile="intake"
              rows={3}
              value={intake.belongings}
              disabled={isDisabled}
              placeholder="Llave de rueda, silla de bebé…"
              onChange={(belongings) => {
                changeIntake({ ...intake, belongings });
              }}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="reception-observations">Observaciones</FieldLabel>
            <DictatedTextarea
              id="reception-observations"
              profile="intake"
              rows={3}
              value={intake.observations}
              disabled={isDisabled}
              onChange={(observations) => {
                changeIntake({ ...intake, observations });
              }}
            />
          </Field>
        </CardContent>
      </Card>
    </>
  );
}
