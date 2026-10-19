'use client';

import { DotLottieReact, setWasmUrl } from '@lottiefiles/dotlottie-react';
import React, { useSyncExternalStore } from 'react';

export type KpiSceneName =
  'open-orders' | 'working' | 'waiting' | 'ready' | 'today-appointments' | 'pending-requests';

interface KpiSceneProps {
  name: KpiSceneName;
}

/**
 * One animation per dashboard count, kept in `public/animations` next to the player's WASM so
 * nothing is fetched from a CDN at runtime. Every file is cropped to its art (see the README
 * there), so `contain` fills the box instead of shrinking the drawing inside empty canvas.
 * ponytail: the WASM is a copy of @lottiefiles/dotlottie-web's; copy it again when that package is bumped.
 */
setWasmUrl('/animations/dotlottie-player.wasm');

const sources: Record<KpiSceneName, string> = {
  'open-orders': '/animations/open-orders.lottie',
  working: '/animations/car-working.lottie',
  waiting: '/animations/car-waiting.lottie',
  ready: '/animations/car-ready.lottie',
  'today-appointments': '/animations/today-appointments.lottie',
  'pending-requests': '/animations/pending-requests.lottie',
};

// Bottom-right, next to the number, whatever the animation's proportions.
const layout: { fit: 'contain'; align: [number, number] } = { fit: 'contain', align: [1, 1] };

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

export function KpiScene({ name }: KpiSceneProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  return (
    <div aria-hidden="true" className="h-24 w-40 min-w-0 shrink sm:h-28 sm:w-44">
      <DotLottieReact
        src={sources[name]}
        loop
        autoplay={!prefersReducedMotion}
        layout={layout}
        className="h-full w-full"
      />
    </div>
  );
}
