import { Button, cn } from '@core/ui';
import { XIcon } from 'lucide-react';

import { SilhouetteDrawing, silhouettePositions } from './damage-silhouettes';

import {
  damageSilhouetteOf,
  damageZoneLabels,
  getDamageNumber,
  MAX_DAMAGE_NOTE_LENGTH,
  setDamageNote,
  silhouetteZones,
  toggleDamageZone,
} from '@/shared';
import { DictatedInput } from '@/shared/components';
import type { DamageMark, VehicleType } from '@/types/entities';

interface ReceptionDamageMapProps {
  idPrefix: string;
  marks: DamageMark[];
  /** Picks the silhouette: a car until the vehicle is known. */
  vehicleType?: VehicleType | null | undefined;
  /** Missing when the person can't change the order. */
  onChange?: ((marks: DamageMark[]) => void) | undefined;
}

/**
 * The vehicle seen from above (car, van, truck or motorcycle, by its type): tap a zone to mark a
 * damage it already had, then say what it is.
 */
export function ReceptionDamageMap({
  idPrefix,
  marks,
  vehicleType,
  onChange,
}: ReceptionDamageMapProps) {
  const silhouette = damageSilhouetteOf[vehicleType ?? 'car'];
  const positions = silhouettePositions[silhouette];

  return (
    <div className="grid gap-6 md:grid-cols-[16rem_1fr]">
      <div className="mx-auto flex w-full max-w-64 flex-col items-center gap-1">
        <span className="text-muted-foreground text-xs font-medium tracking-widest">FRENTE</span>
        <div className="relative aspect-[100/160] w-full">
          <SilhouetteDrawing silhouette={silhouette} />
          {silhouetteZones[silhouette].map((zone) => {
            const number = getDamageNumber(marks, zone);
            const { x, y } = positions[zone] ?? { x: 50, y: 50 };
            return (
              <button
                key={zone}
                type="button"
                aria-label={`Marcar daño: ${damageZoneLabels[zone]}`}
                aria-pressed={number !== null}
                disabled={!onChange}
                onClick={() => {
                  onChange?.(toggleDamageZone(marks, zone));
                }}
                style={{ left: `${String(x)}%`, top: `${String(y)}%` }}
                className={cn(
                  'group focus-visible:ring-ring absolute flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:outline-none disabled:cursor-default'
                )}
              >
                {/* The tap area stays 44px; only marked zones show a big numbered dot. */}
                <span
                  className={cn(
                    'flex items-center justify-center rounded-full text-sm font-semibold transition-all',
                    number === null
                      ? 'bg-muted-foreground/35 group-hover:bg-primary/40 group-disabled:group-hover:bg-muted-foreground/35 size-2.5 group-hover:size-4'
                      : 'bg-primary text-primary-foreground size-8 shadow-sm'
                  )}
                >
                  {number}
                </span>
              </button>
            );
          })}
        </div>
        <span className="text-muted-foreground text-xs font-medium tracking-widest">TRASERA</span>
      </div>
      <div className="flex flex-col gap-2">
        {marks.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Tocá una parte del vehículo para marcar un daño que ya tenía.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {marks.map((mark) => (
              <li key={mark.zone} className="flex items-center gap-2">
                <span className="bg-primary text-primary-foreground flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold">
                  {getDamageNumber(marks, mark.zone)}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <label htmlFor={`${idPrefix}-note-${mark.zone}`} className="text-sm font-medium">
                    {damageZoneLabels[mark.zone]}
                  </label>
                  <DictatedInput
                    id={`${idPrefix}-note-${mark.zone}`}
                    profile="intake"
                    value={mark.note}
                    maxLength={MAX_DAMAGE_NOTE_LENGTH}
                    placeholder="Qué se ve: raspón, abolladura…"
                    readOnly={!onChange}
                    onChange={(note) => {
                      onChange?.(setDamageNote(marks, mark.zone, note));
                    }}
                  />
                </div>
                {onChange ? (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Quitar la marca: ${damageZoneLabels[mark.zone]}`}
                    onClick={() => {
                      onChange(toggleDamageZone(marks, mark.zone));
                    }}
                  >
                    <XIcon />
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
