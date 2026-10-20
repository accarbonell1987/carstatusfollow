'use client';

import { DotLottieReact, setWasmUrl, type DotLottie } from '@lottiefiles/dotlottie-react';
// The dashboard tests render this with the classic JSX runtime, which needs React in scope.
import React from 'react';

import { useMediaQuery } from '../use-media-query';

/**
 * Plays one of the animations in `public/animations`, next to the player's WASM, so nothing is
 * fetched from a CDN at runtime. Import it from this file, not the barrel, or every page would
 * carry the player. Every file is cropped to its art (see the README there), so
 * `contain` fills the box instead of shrinking the drawing inside empty canvas.
 * ponytail: the WASM is a copy of @lottiefiles/dotlottie-web's; copy it again when that package is bumped.
 */
setWasmUrl('/animations/dotlottie-player.wasm');

export interface LottieSceneProps {
  /** A file under `public/animations`, such as `/animations/empty-orders.lottie`. */
  src: string;
  /** The dashboard loops; an empty list plays once and stays on its last frame. */
  isLooping?: boolean | undefined;
  /** Where the art sits in its box when the proportions differ: [0, 0] top-left, [1, 1] bottom-right. */
  align?: [number, number] | undefined;
  className?: string | undefined;
}

export function LottieScene({
  src,
  isLooping = false,
  align = [0.5, 0.5],
  className,
}: LottieSceneProps) {
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [player, setPlayer] = React.useState<DotLottie | null>(null);

  // Without motion a scene that plays once shows its finished picture, the last frame: some
  // drawings, such as the check of all-done, start from nothing. A loop keeps its first frame.
  React.useEffect(() => {
    if (!player || isLooping || !prefersReducedMotion) {
      return;
    }
    const showLastFrame = () => {
      player.setFrame(Math.max(0, player.totalFrames - 1));
    };
    if (player.isLoaded) {
      showLastFrame();
    }
    player.addEventListener('load', showLastFrame);
    return () => {
      player.removeEventListener('load', showLastFrame);
    };
  }, [player, isLooping, prefersReducedMotion]);

  return (
    <div aria-hidden="true" className={className}>
      <DotLottieReact
        src={src}
        loop={isLooping}
        autoplay={!prefersReducedMotion}
        layout={{ fit: 'contain', align }}
        dotLottieRefCallback={setPlayer}
        className="h-full w-full"
      />
    </div>
  );
}
