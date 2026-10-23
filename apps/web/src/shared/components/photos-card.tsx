'use client';

import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Spinner,
} from '@core/ui';
import { StarIcon } from 'lucide-react';

import { EmptyState } from './empty-state';
import { PhotoPickerButton } from './photo-picker-button';

import type { Photo } from '@/types/entities';

interface PhotosCardProps {
  photos: Photo[];
  loadError: string | null;
  pendingUploads: number;
  /** What the card says while there are no photos. */
  emptyMessage: string;
  /** A rule worth knowing next to the photos, such as a minimum. */
  description?: string | undefined;
  /** Left out where photos are only shown, such as the customer portal. */
  onAdd?: ((files: File[]) => void) | undefined;
  onOpen: (photo: Photo) => void;
}

/** A grid of photos of an order or a vehicle, opening each one full size. */
export function PhotosCard({
  photos,
  loadError,
  pendingUploads,
  emptyMessage,
  description,
  onAdd,
  onOpen,
}: PhotosCardProps) {
  const isEmpty = photos.length === 0 && pendingUploads === 0;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <CardTitle>Fotos{photos.length > 0 ? ` (${String(photos.length)})` : ''}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </div>
        {onAdd ? (
          <PhotoPickerButton label="Agregar fotos" isDisabled={Boolean(loadError)} onPick={onAdd} />
        ) : null}
      </CardHeader>
      <CardContent>
        {loadError ? (
          <p className="text-destructive text-sm">{loadError}</p>
        ) : isEmpty ? (
          <EmptyState illustration="photos" title="Sin fotos todavía" description={emptyMessage} />
        ) : (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {photos.map((photo, index) => (
              <li key={photo.id} className="relative">
                <button
                  type="button"
                  className="bg-muted block aspect-square w-full overflow-hidden rounded-md focus-visible:outline-2"
                  onClick={() => {
                    onOpen(photo);
                  }}
                  aria-label={photo.caption ?? `Ver foto ${String(index + 1)}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- signed links from object storage, not optimizable by next/image */}
                  <img
                    src={photo.thumbnailUrl ?? photo.url}
                    alt={photo.caption ?? ''}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </button>
                {photo.isCover ? (
                  <Badge className="pointer-events-none absolute bottom-1 left-1 gap-1">
                    <StarIcon className="fill-current" />
                    Portada
                  </Badge>
                ) : null}
              </li>
            ))}
            {Array.from({ length: pendingUploads }, (_, index) => (
              <li
                key={`pending-${String(index)}`}
                className="bg-muted text-muted-foreground flex aspect-square flex-col items-center justify-center gap-1 rounded-md text-xs"
              >
                <Spinner />
                Subiendo…
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
