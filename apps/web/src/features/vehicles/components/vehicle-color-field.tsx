'use client';

import { cn, Field, FieldDescription, FieldLabel } from '@core/ui';
import { CheckIcon, PipetteIcon } from 'lucide-react';

import { findNearestVehicleColor, getVehicleColorHex, vehicleColors } from '../vehicle-colors';

import { DictatedInput } from '@/shared/components';

interface VehicleColorFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/**
 * Color as one tap on a swatch, a free pick that saves the closest common name, or plain text
 * for anything else (tornasolado, ploteado).
 */
export function VehicleColorField({ value, onChange }: VehicleColorFieldProps) {
  const selectedHex = getVehicleColorHex(value);

  return (
    <Field>
      <FieldLabel htmlFor="vehicle-color">Color</FieldLabel>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Colores comunes">
        {vehicleColors.map((color) => {
          const isSelected = selectedHex === color.hex;
          return (
            <button
              key={color.name}
              type="button"
              title={color.name}
              aria-label={color.name}
              aria-pressed={isSelected}
              className={cn(
                'border-border flex size-8 items-center justify-center rounded-full border shadow-sm transition-transform hover:scale-110',
                isSelected && 'ring-ring ring-2 ring-offset-2'
              )}
              style={{ backgroundColor: color.hex }}
              onClick={() => {
                onChange(color.name);
              }}
            >
              {isSelected ? (
                <CheckIcon className="size-4 text-white mix-blend-difference" aria-hidden />
              ) : null}
            </button>
          );
        })}
        <label
          title="Elegir otro color"
          className="border-border text-muted-foreground relative flex size-8 cursor-pointer items-center justify-center rounded-full border border-dashed hover:scale-110"
        >
          <PipetteIcon className="size-4" aria-hidden />
          <span className="sr-only">Elegir otro color</span>
          <input
            type="color"
            className="absolute inset-0 cursor-pointer opacity-0"
            value={selectedHex ?? '#808080'}
            onChange={(event) => {
              const nearest = findNearestVehicleColor(event.target.value);
              if (nearest) {
                onChange(nearest.name);
              }
            }}
          />
        </label>
      </div>
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className={cn(
            'border-border size-5 shrink-0 rounded-full border',
            selectedHex ? '' : 'bg-muted'
          )}
          style={selectedHex ? { backgroundColor: selectedHex } : undefined}
        />
        <DictatedInput
          id="vehicle-color"
          placeholder="O escribilo"
          value={value}
          onChange={(value) => {
            onChange(value);
          }}
        />
      </div>
      <FieldDescription>
        Tocá un color o usá el gotero; se guarda el nombre y lo podés corregir a mano.
      </FieldDescription>
    </Field>
  );
}
