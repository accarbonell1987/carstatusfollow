import { cn } from '@core/ui';

import { WarningLightIcon } from './warning-light-icon';

import { warningLightLabels, warningLights, warningLightSeverity } from '@/shared';
import type { WarningLight } from '@/types/entities';

/** A light that is on takes the dashboard's colour: red to stop, amber to check. */
const onClasses = {
  danger: 'border-destructive/50 bg-destructive/10 text-destructive',
  warning: 'border-warning/50 bg-warning/10 text-warning',
} as const;

interface ReceptionWarningLightsProps {
  lights: WarningLight[];
  /** Missing when the person can't change the order. */
  onChange?: ((lights: WarningLight[]) => void) | undefined;
}

/** The dashboard lights as buttons that light up when the vehicle came in with them on. */
export function ReceptionWarningLights({ lights, onChange }: ReceptionWarningLightsProps) {
  const handleToggle = (light: WarningLight) => {
    onChange?.(lights.includes(light) ? lights.filter((on) => on !== light) : [...lights, light]);
  };

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2">
      {warningLights.map((light) => {
        const isOn = lights.includes(light);
        return (
          <button
            key={light}
            type="button"
            aria-pressed={isOn}
            disabled={!onChange}
            onClick={() => {
              handleToggle(light);
            }}
            className={cn(
              'focus-visible:ring-ring flex min-h-18 flex-col items-center justify-center gap-1.5 rounded-md border-[1.5px] px-2 py-2 text-center text-xs leading-tight font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:cursor-default',
              isOn
                ? onClasses[warningLightSeverity[light]]
                : 'text-muted-foreground hover:bg-muted/50'
            )}
          >
            <WarningLightIcon light={light} className="size-7 shrink-0" />
            <span className="text-balance">{warningLightLabels[light]}</span>
          </button>
        );
      })}
    </div>
  );
}
