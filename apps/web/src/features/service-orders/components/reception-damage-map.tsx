import { Button, Input, cn } from '@core/ui';
import { XIcon } from 'lucide-react';

import {
  damageZoneLabels,
  damageZones,
  getDamageNumber,
  MAX_DAMAGE_NOTE_LENGTH,
  setDamageNote,
  toggleDamageZone,
} from '@/shared';
import type { DamageMark, DamageZone } from '@/types/entities';

/** Where each zone's button sits on the top view, in percent of the drawing (front on top). */
const zonePositions: Record<DamageZone, { x: number; y: number }> = {
  front_bumper: { x: 50, y: 6 },
  hood: { x: 50, y: 19 },
  windshield: { x: 50, y: 32 },
  roof: { x: 50, y: 48 },
  front_left_fender: { x: 18, y: 22 },
  front_right_fender: { x: 82, y: 22 },
  front_left_door: { x: 16, y: 40 },
  front_right_door: { x: 84, y: 40 },
  rear_left_door: { x: 16, y: 60 },
  rear_right_door: { x: 84, y: 60 },
  trunk: { x: 50, y: 80 },
  rear_bumper: { x: 50, y: 94 },
};

interface ReceptionDamageMapProps {
  idPrefix: string;
  marks: DamageMark[];
  /** Missing when the person can't change the order. */
  onChange?: ((marks: DamageMark[]) => void) | undefined;
}

/** A car seen from above: tap a zone to mark a damage it already had, then say what it is. */
export function ReceptionDamageMap({ idPrefix, marks, onChange }: ReceptionDamageMapProps) {
  return (
    <div className="grid gap-6 md:grid-cols-[16rem_1fr]">
      <div className="mx-auto flex w-full max-w-64 flex-col items-center gap-1">
        <span className="text-muted-foreground text-xs font-medium tracking-widest">FRENTE</span>
        <div className="relative aspect-[100/160] w-full">
          <svg viewBox="0 0 100 160" className="absolute inset-0 size-full" aria-hidden>
            <rect x="3" y="30" width="9" height="26" rx="3" className="fill-foreground/15" />
            <rect x="88" y="30" width="9" height="26" rx="3" className="fill-foreground/15" />
            <rect x="3" y="104" width="9" height="26" rx="3" className="fill-foreground/15" />
            <rect x="88" y="104" width="9" height="26" rx="3" className="fill-foreground/15" />
            <rect
              x="12"
              y="6"
              width="76"
              height="148"
              rx="30"
              className="fill-muted stroke-border"
              strokeWidth="1.5"
            />
            <path d="M 28 52 L 72 52 L 66 36 L 34 36 Z" className="fill-background stroke-border" />
            <path
              d="M 30 112 L 70 112 L 66 126 L 34 126 Z"
              className="fill-background stroke-border"
            />
            <rect
              x="30"
              y="58"
              width="40"
              height="48"
              rx="8"
              className="fill-background/60 stroke-border"
            />
          </svg>
          {damageZones.map((zone) => {
            const number = getDamageNumber(marks, zone);
            const { x, y } = zonePositions[zone];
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
            Tocá una parte del auto para marcar un daño que ya tenía.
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
                  <Input
                    id={`${idPrefix}-note-${mark.zone}`}
                    value={mark.note}
                    maxLength={MAX_DAMAGE_NOTE_LENGTH}
                    placeholder="Qué se ve: raspón, abolladura…"
                    readOnly={!onChange}
                    onChange={(event) => {
                      onChange?.(setDamageNote(marks, mark.zone, event.target.value));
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
