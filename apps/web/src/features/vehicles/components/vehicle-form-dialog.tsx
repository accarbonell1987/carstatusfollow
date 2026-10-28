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
import type { ReactNode, SyntheticEvent } from 'react';

import { MAX_VEHICLE_PHOTOS, usageUnitLabels, vehicleTypeLabels } from '../vehicles.constants';
import { isVehicleFormComplete, type VehicleFormData } from '../vehicles.types';

import { VehicleColorField } from './vehicle-color-field';
import { VehiclePhotosField } from './vehicle-photos-field';

import { usageUnitShortLabels } from '@/shared';
import { DictatedInput, DictatedTextarea, NumberInput } from '@/shared/components';

interface VehicleFormDialogProps {
  open: boolean;
  isEditing: boolean;
  formData: VehicleFormData;
  /** Offered under Marca and Modelo; any other text is still accepted. */
  makeSuggestions: string[];
  modelSuggestions: string[];
  isSaving: boolean;
  /** The owner picker, already wired by the page. */
  ownerPicker: ReactNode;
  onFormChange: (formData: VehicleFormData) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function VehicleFormDialog({
  open,
  isEditing,
  formData,
  makeSuggestions,
  modelSuggestions,
  isSaving,
  ownerPicker,
  onFormChange,
  onSubmit,
  onClose,
}: VehicleFormDialogProps) {
  const setField = <K extends keyof VehicleFormData>(key: K, value: VehicleFormData[K]) => {
    onFormChange({ ...formData, [key]: value });
  };

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Editar vehículo' : 'Nuevo vehículo'}</DialogTitle>
            <DialogDescription>
              {isEditing
                ? 'Dueño, marca y modelo son obligatorios. Las fotos se cambian desde la página del vehículo.'
                : 'Dueño, marca, modelo y al menos una foto son obligatorios. La patente se guarda sin espacios ni guiones.'}
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <Field>
              <FieldLabel htmlFor="vehicle-owner">Dueño</FieldLabel>
              {ownerPicker}
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field>
                <FieldLabel htmlFor="vehicle-type">Tipo</FieldLabel>
                <Select
                  value={formData.type}
                  onValueChange={(value) => {
                    setField('type', value as VehicleFormData['type']);
                  }}
                >
                  <SelectTrigger id="vehicle-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(vehicleTypeLabels).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="vehicle-make">Marca</FieldLabel>
                <DictatedInput
                  id="vehicle-make"
                  list="vehicle-make-suggestions"
                  autoComplete="off"
                  value={formData.make}
                  onChange={(value) => {
                    setField('make', value);
                  }}
                  required
                />
                <SuggestionList id="vehicle-make-suggestions" names={makeSuggestions} />
              </Field>
              <Field>
                <FieldLabel htmlFor="vehicle-model">Modelo</FieldLabel>
                <DictatedInput
                  id="vehicle-model"
                  list="vehicle-model-suggestions"
                  autoComplete="off"
                  value={formData.model}
                  onChange={(value) => {
                    setField('model', value);
                  }}
                  required
                />
                <SuggestionList id="vehicle-model-suggestions" names={modelSuggestions} />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="vehicle-plate">Patente</FieldLabel>
                <Input
                  id="vehicle-plate"
                  className="uppercase"
                  value={formData.plate}
                  onChange={(event) => {
                    setField('plate', event.target.value);
                  }}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="vehicle-year">Año</FieldLabel>
                <Input
                  id="vehicle-year"
                  type="number"
                  inputMode="numeric"
                  value={formData.year}
                  onChange={(event) => {
                    setField('year', event.target.value);
                  }}
                />
              </Field>
            </div>
            <VehicleColorField
              value={formData.color}
              onChange={(color) => {
                setField('color', color);
              }}
            />
            <Field>
              <FieldLabel htmlFor="vehicle-vin">VIN / número de chasis</FieldLabel>
              <Input
                id="vehicle-vin"
                className="uppercase"
                maxLength={17}
                value={formData.vin}
                onChange={(event) => {
                  setField('vin', event.target.value);
                }}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="vehicle-odometer">Uso actual</FieldLabel>
                <NumberInput
                  id="vehicle-odometer"
                  suffix={usageUnitShortLabels[formData.usageUnit]}
                  value={formData.currentOdometer}
                  onChange={(value) => {
                    setField('currentOdometer', value);
                  }}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="vehicle-unit">Se mide en</FieldLabel>
                <Select
                  value={formData.usageUnit}
                  onValueChange={(value) => {
                    setField('usageUnit', value as VehicleFormData['usageUnit']);
                  }}
                >
                  <SelectTrigger id="vehicle-unit">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(usageUnitLabels).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            {isEditing ? null : (
              <VehiclePhotosField
                files={formData.photos}
                maxFiles={MAX_VEHICLE_PHOTOS}
                isDisabled={isSaving}
                onChange={(photos) => {
                  setField('photos', photos);
                }}
              />
            )}
            <Field>
              <FieldLabel htmlFor="vehicle-notes">Notas</FieldLabel>
              <DictatedTextarea
                id="vehicle-notes"
                rows={3}
                value={formData.notes}
                onChange={(value) => {
                  setField('notes', value);
                }}
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              <XIcon />
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSaving || !isVehicleFormComplete(formData, isEditing)}
            >
              <SaveIcon />
              {isSaving ? 'Guardando…' : 'Guardar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface SuggestionListProps {
  id: string;
  names: string[];
}

/**
 * A native datalist: the browser shows it as an accessible dropdown under the input and the
 * input still takes any text, which a select-only picker would not.
 */
function SuggestionList({ id, names }: SuggestionListProps) {
  return (
    <datalist id={id}>
      {names.map((name) => (
        <option key={name} value={name} />
      ))}
    </datalist>
  );
}
