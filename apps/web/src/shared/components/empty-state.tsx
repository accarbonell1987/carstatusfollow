'use client';

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@core/ui';
import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';

import { illustrations, type IllustrationName } from '../illustrations';

// The player and its WASM only load when an empty list actually shows.
const LottieScene = dynamic(() => import('./lottie-scene').then((module) => module.LottieScene), {
  ssr: false,
});

export interface EmptyStateProps {
  illustration: IllustrationName;
  title: string;
  description?: string | undefined;
  /** A button to start filling the list, such as "Nueva orden". */
  action?: ReactNode;
}

/** An empty list or screen: a short animation that plays once, what is missing and what to do. */
export function EmptyState({ illustration, title, description, action }: EmptyStateProps) {
  return (
    <Empty className="gap-4 py-10">
      <EmptyHeader>
        <EmptyMedia>
          <LottieScene src={illustrations[illustration]} className="h-28 w-36" />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        {description ? <EmptyDescription>{description}</EmptyDescription> : null}
      </EmptyHeader>
      {action ? <EmptyContent>{action}</EmptyContent> : null}
    </Empty>
  );
}

export interface ListEmptyStateProps extends EmptyStateProps {
  /** A search or filter is on, so the list may be empty only because of it. */
  isFiltered: boolean;
}

/** An empty list that tells "the search found nothing" apart from "there is nothing yet". */
export function ListEmptyState({ isFiltered, ...empty }: ListEmptyStateProps) {
  if (isFiltered) {
    return (
      <EmptyState
        illustration="search"
        title="No hay resultados"
        description="Probá con otra búsqueda o sacá el filtro."
      />
    );
  }
  return <EmptyState {...empty} />;
}
