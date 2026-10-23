import type { DamageSilhouette } from '@/shared';
import type { DamageZone } from '@/types/entities';

type Positions = Partial<Record<DamageZone, { x: number; y: number }>>;

/**
 * Where each zone's button sits on each top view, in percent of the drawing (front on top).
 * The drawings share a 100 × 160 box so the buttons keep their 44 px tap area on all of them.
 */
export const silhouettePositions: Record<DamageSilhouette, Positions> = {
  car: {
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
  },
  van: {
    front_bumper: { x: 50, y: 5 },
    hood: { x: 50, y: 13 },
    windshield: { x: 50, y: 23 },
    roof: { x: 50, y: 52 },
    front_left_fender: { x: 18, y: 14 },
    front_right_fender: { x: 82, y: 14 },
    front_left_door: { x: 16, y: 31 },
    front_right_door: { x: 84, y: 31 },
    rear_left_door: { x: 16, y: 60 },
    rear_right_door: { x: 84, y: 60 },
    rear_doors: { x: 50, y: 86 },
    rear_bumper: { x: 50, y: 96 },
  },
  truck: {
    front_bumper: { x: 50, y: 4 },
    windshield: { x: 50, y: 12 },
    roof: { x: 50, y: 22 },
    front_left_fender: { x: 16, y: 8 },
    front_right_fender: { x: 84, y: 8 },
    front_left_door: { x: 14, y: 22 },
    front_right_door: { x: 86, y: 22 },
    cargo_left: { x: 14, y: 62 },
    cargo_right: { x: 86, y: 62 },
    cargo_top: { x: 50, y: 62 },
    rear_doors: { x: 50, y: 90 },
    rear_bumper: { x: 50, y: 97 },
  },
  motorcycle: {
    front_wheel: { x: 50, y: 9 },
    handlebar: { x: 50, y: 25 },
    fuel_tank: { x: 50, y: 41 },
    left_side: { x: 22, y: 52 },
    right_side: { x: 78, y: 52 },
    seat: { x: 50, y: 60 },
    exhaust: { x: 80, y: 76 },
    rear_wheel: { x: 50, y: 91 },
  },
};

const body = 'fill-muted stroke-border';
const glass = 'fill-background stroke-border';
const wheel = 'fill-foreground/15';

/** The vehicle seen from above, in theme colours so it follows light and dark mode. */
export function SilhouetteDrawing({ silhouette }: { silhouette: DamageSilhouette }) {
  return (
    <svg viewBox="0 0 100 160" className="absolute inset-0 size-full" aria-hidden>
      {silhouette === 'car' ? (
        <>
          <rect x="3" y="30" width="9" height="26" rx="3" className={wheel} />
          <rect x="88" y="30" width="9" height="26" rx="3" className={wheel} />
          <rect x="3" y="104" width="9" height="26" rx="3" className={wheel} />
          <rect x="88" y="104" width="9" height="26" rx="3" className={wheel} />
          <rect x="12" y="6" width="76" height="148" rx="30" className={body} strokeWidth="1.5" />
          <path d="M 28 52 L 72 52 L 66 36 L 34 36 Z" className={glass} />
          <path d="M 30 112 L 70 112 L 66 126 L 34 126 Z" className={glass} />
          <rect
            x="30"
            y="58"
            width="40"
            height="48"
            rx="8"
            className="fill-background/60 stroke-border"
          />
        </>
      ) : null}
      {silhouette === 'van' ? (
        <>
          <rect x="3" y="18" width="9" height="24" rx="3" className={wheel} />
          <rect x="88" y="18" width="9" height="24" rx="3" className={wheel} />
          <rect x="3" y="112" width="9" height="24" rx="3" className={wheel} />
          <rect x="88" y="112" width="9" height="24" rx="3" className={wheel} />
          <rect x="12" y="4" width="76" height="152" rx="14" className={body} strokeWidth="1.5" />
          <path d="M 26 42 L 74 42 L 68 28 L 32 28 Z" className={glass} />
          <rect
            x="22"
            y="48"
            width="56"
            height="78"
            rx="4"
            className="fill-background/60 stroke-border"
          />
          <line x1="50" y1="132" x2="50" y2="154" className="stroke-border" />
        </>
      ) : null}
      {silhouette === 'truck' ? (
        <>
          <rect x="2" y="10" width="9" height="20" rx="3" className={wheel} />
          <rect x="89" y="10" width="9" height="20" rx="3" className={wheel} />
          <rect x="2" y="104" width="9" height="20" rx="3" className={wheel} />
          <rect x="89" y="104" width="9" height="20" rx="3" className={wheel} />
          <rect x="2" y="126" width="9" height="20" rx="3" className={wheel} />
          <rect x="89" y="126" width="9" height="20" rx="3" className={wheel} />
          <rect x="11" y="2" width="78" height="40" rx="10" className={body} strokeWidth="1.5" />
          <path d="M 22 24 L 78 24 L 74 12 L 26 12 Z" className={glass} />
          <rect x="8" y="46" width="84" height="110" rx="3" className={body} strokeWidth="1.5" />
          <line x1="8" y1="150" x2="92" y2="150" className="stroke-border" />
        </>
      ) : null}
      {silhouette === 'motorcycle' ? (
        <>
          <rect x="43" y="2" width="14" height="28" rx="7" className={wheel} />
          <rect x="43" y="130" width="14" height="28" rx="7" className={wheel} />
          <rect x="20" y="36" width="60" height="5" rx="2.5" className="fill-foreground/25" />
          <rect x="34" y="30" width="32" height="104" rx="16" className={body} strokeWidth="1.5" />
          <ellipse cx="50" cy="66" rx="12" ry="18" className={glass} />
          <rect x="66" y="104" width="8" height="30" rx="4" className="fill-foreground/20" />
        </>
      ) : null}
    </svg>
  );
}
