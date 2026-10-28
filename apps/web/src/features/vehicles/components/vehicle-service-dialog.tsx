'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@core/ui';
import { SaveIcon, XIcon } from 'lucide-react';
import type { SyntheticEvent } from 'react';

import {
  isPlanFormComplete,
  type PlanDialogMode,
  type PlanServiceFormData,
} from '../maintenance-plan';

import { describeInterval } from '@/shared';
import { NumberInput, SegmentedControl } from '@/shared/components';
import type { ServiceType, VehiclePlanItem } from '@/types/entities';

const titles: Record<PlanDialogMode, string> = {
  add: 'Agregar service al plan',
  interval: 'Cambiar intervalo',
  lastDone: 'Cargar la última vez',
};

interface VehicleServiceDialogProps {
  mode: PlanDialogMode | null;
  /** The row it edits; null when adding a service. */
  item: VehiclePlanItem | null;
  vehicleName: string;
  distanceUnit: string;
  serviceTypes: ServiceType[];
  formData: PlanServiceFormData;
  today: string;
  isSaving: boolean;
  onFormChange: (formData: PlanServiceFormData) => void;
  onSubmit: () => void;
  onClose: () => void;
}

/** Adds a service to one vehicle's plan, changes how often it comes back, or says when it was last done. */
export function VehicleServiceDialog({
  mode,
  item,
  vehicleName,
  distanceUnit,
  serviceTypes,
  formData,
  today,
  isSaving,
  onFormChange,
  onSubmit,
  onClose,
}: VehicleServiceDialogProps) {
  const setField = <K extends keyof PlanServiceFormData>(key: K, value: PlanServiceFormData[K]) => {
    onFormChange({ ...formData, [key]: value });
  };

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  const isComplete = mode !== null && isPlanFormComplete(formData, mode, today, item?.rule ?? null);
  const hasIntervals = mode === 'add' || mode === 'interval';
  const hasLastDone = mode === 'add' || mode === 'lastDone';

  return (
    <Dialog
      open={mode !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{mode ? titles[mode] : ''}</DialogTitle>
            <DialogDescription>
              {vehicleName}
              {item ? ` · ${item.serviceType.name}` : ''}. Se agenda el próximo desde la última vez
              que se hizo. Vence por lo que llegue primero.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            {mode === 'add' ? (
              <Field>
                <FieldLabel htmlFor="plan-service">Service</FieldLabel>
                <Select
                  value={formData.serviceTypeId}
                  onValueChange={(value) => {
                    setField('serviceTypeId', value);
                  }}
                >
                  <SelectTrigger id="plan-service">
                    <SelectValue placeholder="Elegí un service del catálogo" />
                  </SelectTrigger>
                  <SelectContent>
                    {serviceTypes.map((serviceType) => (
                      <SelectItem key={serviceType.id} value={serviceType.id}>
                        {serviceType.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {serviceTypes.length === 0 ? (
                  <FieldDescription>
                    No quedan servicios del catálogo para agregar. Cargalos en Servicios.
                  </FieldDescription>
                ) : null}
              </Field>
            ) : null}
            {hasIntervals ? (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel htmlFor="plan-distance">Cada ({distanceUnit})</FieldLabel>
                    <NumberInput
                      id="plan-distance"
                      value={formData.everyDistance}
                      suffix={distanceUnit}
                      onChange={(value) => {
                        setField('everyDistance', value);
                      }}
                      placeholder="10.000"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="plan-months">Cada (meses)</FieldLabel>
                    <Input
                      id="plan-months"
                      inputMode="numeric"
                      value={formData.everyMonths}
                      onChange={(event) => {
                        setField('everyMonths', event.target.value);
                      }}
                      placeholder="6"
                    />
                  </Field>
                </div>
                <FieldDescription>
                  Completá uno o los dos. Valen solo para este vehículo; si son los del plan del
                  taller, sigue al del taller.
                </FieldDescription>
              </>
            ) : item?.rule ? (
              <FieldDescription>{describeInterval(item.rule, distanceUnit)}.</FieldDescription>
            ) : null}
            {hasLastDone ? (
              <>
                <Field>
                  <FieldLabel>Última vez que se hizo</FieldLabel>
                  <SegmentedControl
                    label="Última vez que se hizo"
                    value={formData.isLastDoneKnown ? 'known' : 'unknown'}
                    onChange={(value) => {
                      setField('isLastDoneKnown', value === 'known');
                    }}
                    options={[
                      { value: 'known', label: 'La sé' },
                      { value: 'unknown', label: 'No sé' },
                    ]}
                  />
                </Field>
                {formData.isLastDoneKnown ? (
                  <div className="grid grid-cols-2 gap-4">
                    <Field>
                      <FieldLabel htmlFor="plan-last-date">Fecha</FieldLabel>
                      <Input
                        id="plan-last-date"
                        type="date"
                        max={today}
                        value={formData.lastDoneOn}
                        onChange={(event) => {
                          setField('lastDoneOn', event.target.value);
                        }}
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="plan-last-odometer">Kilometraje</FieldLabel>
                      <NumberInput
                        id="plan-last-odometer"
                        value={formData.lastDoneOdometer}
                        suffix={distanceUnit}
                        onChange={(value) => {
                          setField('lastDoneOdometer', value);
                        }}
                      />
                    </Field>
                  </div>
                ) : (
                  <FieldDescription>
                    Queda <strong>Por vencer</strong> desde hoy y aparece en Llamar hoy, para que
                    confirmes con el cliente cuándo se hizo.
                  </FieldDescription>
                )}
              </>
            ) : null}
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              <XIcon />
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving || !isComplete}>
              <SaveIcon />
              {isSaving ? 'Guardando…' : 'Guardar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
