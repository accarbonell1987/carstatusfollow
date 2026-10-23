import { RadioGroup, RadioGroupItem } from '@core/ui';

import { fuelGaugeAngle, fuelLevelLabels, fuelLevels } from '@/shared';
import type { FuelLevel } from '@/types/entities';

interface ReceptionFuelGaugeProps {
  idPrefix: string;
  level: FuelLevel | null;
  /** Missing when the person can't change the order. */
  onChange?: ((level: FuelLevel | null) => void) | undefined;
}

/** A half-circle gauge whose needle follows the chosen level, with the five levels to pick. */
export function ReceptionFuelGauge({ idPrefix, level, onChange }: ReceptionFuelGaugeProps) {
  const angle = fuelGaugeAngle(level);

  return (
    <div className="flex flex-col items-center gap-3">
      <svg
        viewBox="0 0 200 118"
        className="w-full max-w-56"
        role="img"
        aria-label={`Combustible: ${level ? fuelLevelLabels[level] : 'sin dato'}`}
      >
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          className="stroke-border fill-none"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {[-80, -40, 0, 40, 80].map((tick) => (
          <line
            key={tick}
            x1="100"
            y1="28"
            x2="100"
            y2="36"
            className="stroke-muted-foreground/60"
            strokeWidth="2"
            transform={`rotate(${String(tick)} 100 100)`}
          />
        ))}
        {angle === null ? null : (
          <g
            className="origin-[100px_100px] transition-transform duration-300"
            style={{ transform: `rotate(${String(angle)}deg)` }}
          >
            <line
              x1="100"
              y1="100"
              x2="100"
              y2="40"
              className="stroke-primary"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>
        )}
        <circle cx="100" cy="100" r="7" className="fill-primary" />
        <text x="20" y="116" textAnchor="middle" className="fill-muted-foreground text-[11px]">
          E
        </text>
        <text x="180" y="116" textAnchor="middle" className="fill-muted-foreground text-[11px]">
          F
        </text>
      </svg>
      <RadioGroup
        aria-label="Nivel de combustible"
        value={level ?? ''}
        disabled={!onChange}
        onValueChange={(value) => {
          onChange?.(value as FuelLevel);
        }}
        className="grid w-full grid-cols-5 gap-1.5"
      >
        {fuelLevels.map((option) => (
          <label
            key={option}
            htmlFor={`${idPrefix}-fuel-${option}`}
            className="has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:text-primary flex cursor-pointer flex-col items-center gap-1.5 rounded-md border px-1 py-2 text-xs"
          >
            <RadioGroupItem id={`${idPrefix}-fuel-${option}`} value={option} />
            {fuelLevelLabels[option]}
          </label>
        ))}
      </RadioGroup>
    </div>
  );
}
