import React from 'react';

export type VehicleSceneState = 'working' | 'waiting' | 'ready';

interface VehicleSceneProps {
  state: VehicleSceneState;
}

/** A small car, drawn once; what moves around it says what the number next to it means. */
function Car() {
  return (
    <g className="vehicle-scene__car">
      <path
        d="M10 30 L16 18 Q18 14 23 14 H47 Q52 14 55 18 L62 24 H74 Q80 24 80 30 V34 Q80 36 78 36 H8 Q6 36 6 34 V32 Q6 30 10 30 Z"
        fill="currentColor"
      />
      <path d="M22 18 H34 V24 H18 Z M38 18 H48 L53 24 H38 Z" className="fill-background" />
      <g className="vehicle-scene__wheel">
        <circle cx="22" cy="36" r="5" fill="currentColor" />
        <circle cx="22" cy="36" r="2" className="fill-background" />
      </g>
      <g className="vehicle-scene__wheel">
        <circle cx="66" cy="36" r="5" fill="currentColor" />
        <circle cx="66" cy="36" r="2" className="fill-background" />
      </g>
    </g>
  );
}

export function VehicleScene({ state }: VehicleSceneProps) {
  return (
    <svg
      viewBox="0 0 96 48"
      aria-hidden="true"
      className={`vehicle-scene vehicle-scene--${state} text-muted-foreground h-12 w-24 shrink-0`}
    >
      {state === 'working' ? (
        <>
          <rect x="4" y="43" width="88" height="3" rx="1.5" fill="currentColor" opacity="0.35" />
          <g className="vehicle-scene__lift">
            <rect x="12" y="39" width="72" height="3" rx="1.5" fill="currentColor" opacity="0.6" />
            <Car />
          </g>
          <rect x="26" y="40" width="3" height="6" fill="currentColor" opacity="0.35" />
          <rect x="67" y="40" width="3" height="6" fill="currentColor" opacity="0.35" />
        </>
      ) : null}
      {state === 'waiting' ? (
        <>
          <Car />
          <g className="vehicle-scene__wrench" transform="translate(84 10)">
            <path
              d="M-2 -8 A6 6 0 1 1 2 -8 L2 -1 L8 6 L5 9 L-1 2 L-2 2 Z"
              fill="currentColor"
              transform="rotate(45)"
            />
          </g>
        </>
      ) : null}
      {state === 'ready' ? (
        <>
          <g className="vehicle-scene__road" stroke="currentColor" strokeWidth="2" opacity="0.45">
            <line x1="0" y1="44" x2="96" y2="44" strokeDasharray="10 8" />
          </g>
          <Car />
        </>
      ) : null}
    </svg>
  );
}
