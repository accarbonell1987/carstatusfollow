'use client';

import { DotLottieReact, setWasmUrl } from '@lottiefiles/dotlottie-react';
import React, { useSyncExternalStore } from 'react';

export type VehicleSceneState = 'working' | 'waiting' | 'ready';

interface VehicleSceneProps {
  state: VehicleSceneState;
}

/**
 * Free LottieFiles animations (Lottie Simple License), kept in `public/animations` next to
 * the player's WASM so nothing is fetched from a CDN at runtime.
 * ponytail: the WASM is a copy of @lottiefiles/dotlottie-web's; copy it again when that package is bumped.
 */
setWasmUrl('/animations/dotlottie-player.wasm');

const sources: Record<VehicleSceneState, string> = {
  working: '/animations/car-working.lottie',
  waiting: '/animations/car-waiting.lottie',
  ready: '/animations/car-ready.lottie',
};

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void) {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener('change', onChange);
  return () => {
    media.removeEventListener('change', onChange);
  };
}

/** Whether to play at all; the first frame still shows when the viewer prefers no motion. */
function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(reducedMotionQuery).matches,
    () => false
  );
}

export function VehicleScene({ state }: VehicleSceneProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  return (
    <div aria-hidden="true" className="h-14 w-24 shrink-0">
      <DotLottieReact src={sources[state]} loop autoplay={!prefersReducedMotion} />
    </div>
  );
}
