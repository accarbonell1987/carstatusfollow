'use client';

// The dashboard tests render with the classic JSX runtime, which needs React in scope.
import React from 'react';

// Straight from its file: the barrel would carry the player into every page.
import { LottieScene } from '@/shared/components/lottie-scene';

export type KpiSceneName =
  'open-orders' | 'working' | 'waiting' | 'ready' | 'today-appointments' | 'pending-requests';

interface KpiSceneProps {
  name: KpiSceneName;
}

/** One looping animation per dashboard count, from `public/animations`. */
const sources: Record<KpiSceneName, string> = {
  'open-orders': '/animations/open-orders.lottie',
  working: '/animations/car-working.lottie',
  waiting: '/animations/car-waiting.lottie',
  ready: '/animations/car-ready.lottie',
  'today-appointments': '/animations/today-appointments.lottie',
  'pending-requests': '/animations/pending-requests.lottie',
};

export function KpiScene({ name }: KpiSceneProps) {
  // Bottom-right, next to the number, whatever the animation's proportions.
  return (
    <LottieScene
      src={sources[name]}
      isLooping
      align={[1, 1]}
      className="h-24 w-40 min-w-0 shrink sm:h-28 sm:w-44"
    />
  );
}
