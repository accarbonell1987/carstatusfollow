'use client';

import { Field, FieldLabel, ToggleGroup, ToggleGroupItem } from '@core/ui';

import {
  fuelLevelLabels,
  fuelLevels,
  warningLightLabels,
  warningLights,
  type IntakeFormData,
} from '../intake';

import { DictatedTextarea } from './dictated-textarea';

import type { FuelLevel, WarningLight } from '@/types/entities';

interface IntakeFieldsProps {
  /** Keeps the ids apart when two forms share a screen. */
  idPrefix: string;
  formData: IntakeFormData;
  isDisabled?: boolean | undefined;
  onChange: (formData: IntakeFormData) => void;
}

/** What the front desk checks when the vehicle comes in: fuel, lights, damage, belongings. */
export function IntakeFields({ idPrefix, formData, isDisabled, onChange }: IntakeFieldsProps) {
  const texts: {
    key: 'priorDamage' | 'belongings' | 'observations';
    label: string;
    hint: string;
  }[] = [
    {
      key: 'priorDamage',
      label: 'Daños que ya tenía',
      hint: 'Raspón en el paragolpes trasero, faro izquierdo rajado…',
    },
    { key: 'belongings', label: 'Lo que deja el cliente', hint: 'Llave de rueda, silla de bebé…' },
    { key: 'observations', label: 'Otras observaciones', hint: '' },
  ];

  return (
    <>
      <Field>
        <FieldLabel id={`${idPrefix}-fuel-label`}>Combustible</FieldLabel>
        <ToggleGroup
          type="single"
          variant="outline"
          aria-labelledby={`${idPrefix}-fuel-label`}
          value={formData.fuelLevel ?? ''}
          disabled={isDisabled === true}
          onValueChange={(value) => {
            onChange({ ...formData, fuelLevel: value ? (value as FuelLevel) : null });
          }}
          className="w-full flex-wrap"
        >
          {fuelLevels.map((level) => (
            <ToggleGroupItem key={level} value={level} className="flex-1">
              {fuelLevelLabels[level]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>
      <Field>
        <FieldLabel id={`${idPrefix}-lights-label`}>Testigos encendidos</FieldLabel>
        <ToggleGroup
          type="multiple"
          variant="outline"
          aria-labelledby={`${idPrefix}-lights-label`}
          value={formData.warningLights}
          disabled={isDisabled === true}
          onValueChange={(value) => {
            onChange({ ...formData, warningLights: value as WarningLight[] });
          }}
          className="w-full flex-wrap justify-start"
        >
          {warningLights.map((light) => (
            <ToggleGroupItem key={light} value={light}>
              {warningLightLabels[light]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>
      {texts.map((text) => (
        <Field key={text.key}>
          <FieldLabel htmlFor={`${idPrefix}-${text.key}`}>{text.label}</FieldLabel>
          <DictatedTextarea
            id={`${idPrefix}-${text.key}`}
            rows={2}
            value={formData[text.key]}
            placeholder={text.hint}
            disabled={isDisabled === true}
            onChange={(value) => {
              onChange({ ...formData, [text.key]: value });
            }}
          />
        </Field>
      ))}
    </>
  );
}
