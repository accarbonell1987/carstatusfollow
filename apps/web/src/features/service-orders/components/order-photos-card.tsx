'use client';

import { Button, Card, CardContent, CardHeader, CardTitle, Spinner } from '@core/ui';
import { CameraIcon, ImageIcon } from 'lucide-react';
import { useRef } from 'react';

import type { ServiceOrderPhoto } from '@/types/entities';

interface OrderPhotosCardProps {
  photos: ServiceOrderPhoto[];
  loadError: string | null;
  pendingUploads: number;
  onAdd: (files: File[]) => void;
  onOpen: (photo: ServiceOrderPhoto) => void;
}

/** Pictures of the job. On a phone, "Agregar fotos" offers the camera as well as the gallery. */
export function OrderPhotosCard({
  photos,
  loadError,
  pendingUploads,
  onAdd,
  onOpen,
}: OrderPhotosCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isEmpty = photos.length === 0 && pendingUploads === 0;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <CardTitle>Fotos{photos.length > 0 ? ` (${String(photos.length)})` : ''}</CardTitle>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          aria-label="Elegir fotos"
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            // Clearing lets the same file be picked again after a failed upload.
            event.target.value = '';
            if (files.length > 0) {
              onAdd(files);
            }
          }}
        />
        <Button
          variant="outline"
          size="sm"
          disabled={Boolean(loadError)}
          onClick={() => inputRef.current?.click()}
        >
          <CameraIcon />
          Agregar fotos
        </Button>
      </CardHeader>
      <CardContent>
        {loadError ? (
          <p className="text-destructive text-sm">{loadError}</p>
        ) : isEmpty ? (
          <p className="text-muted-foreground flex items-center gap-2 text-sm">
            <ImageIcon className="h-4 w-4" />
            Sin fotos todavía. Sacale una al auto cuando entra: después sirve para cualquier
            reclamo.
          </p>
        ) : (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {photos.map((photo, index) => (
              <li key={photo.id}>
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
                    src={photo.url}
                    alt={photo.caption ?? ''}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </button>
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
