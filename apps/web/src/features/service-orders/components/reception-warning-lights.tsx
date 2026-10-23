import { cn } from '@core/ui';
import {
  BatteryWarningIcon,
  CircleAlertIcon,
  CogIcon,
  DropletsIcon,
  GaugeIcon,
  OctagonAlertIcon,
  ShieldAlertIcon,
  ThermometerIcon,
  type LucideIcon,
} from 'lucide-react';

import { warningLightLabels, warningLights } from '@/shared';
import type { WarningLight } from '@/types/entities';

const lightIcons: Record<WarningLight, LucideIcon> = {
  check_engine: CogIcon,
  oil: DropletsIcon,
  battery: BatteryWarningIcon,
  brakes: OctagonAlertIcon,
  abs: CircleAlertIcon,
  airbag: ShieldAlertIcon,
  temperature: ThermometerIcon,
  tire_pressure: GaugeIcon,
};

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
        const Icon = lightIcons[light];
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
              'focus-visible:ring-ring flex min-h-18 flex-col items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-center text-xs leading-tight font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:cursor-default',
              isOn
                ? 'border-primary/30 bg-primary/10 text-primary'
                : 'text-muted-foreground hover:bg-muted/50'
            )}
          >
            <Icon className="size-5 shrink-0" />
            <span className="text-balance">{warningLightLabels[light]}</span>
          </button>
        );
      })}
    </div>
  );
}
