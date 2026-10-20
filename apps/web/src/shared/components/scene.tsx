'use client';

import { cn } from '@core/ui';
import dynamic from 'next/dynamic';

import { illustrations, type IllustrationName } from '../illustrations';

// The player and its WASM only load on screens that show a scene.
const LottieScene = dynamic(() => import('./lottie-scene').then((module) => module.LottieScene), {
  ssr: false,
});

interface SceneProps {
  illustration: IllustrationName;
  /** Something still going on (a car on the lift) loops; a finished picture plays once. */
  isLooping?: boolean | undefined;
  /** Sets the size; the drawing fits inside it. */
  className?: string | undefined;
}

/** One of the app's drawings, animated, outside an empty list. */
export function Scene({ illustration, isLooping = false, className }: SceneProps) {
  return (
    <LottieScene
      src={illustrations[illustration]}
      isLooping={isLooping}
      className={cn('shrink-0', className)}
    />
  );
}
