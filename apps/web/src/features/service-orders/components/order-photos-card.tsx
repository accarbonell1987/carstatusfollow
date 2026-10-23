'use client';

import { Card, CardContent, CardHeader, CardTitle, Spinner, cn } from '@core/ui';
import { CameraIcon } from 'lucide-react';
import { useRef } from 'react';

import { arrangeOrderPhotos, photoSlotLabels, photoSlots } from '../order-photos';

import { PhotoPickerButton } from '@/shared/components';
import type { Photo, PhotoSlot } from '@/types/entities';

interface OrderPhotosCardProps {
  photos: Photo[];
  loadError: string | null;
  pendingUploads: number;
  /** Missing where photos are only shown (the person can't change the order). */
  onAddToSlot?: ((slot: PhotoSlot, files: File[]) => void) | undefined;
  onAddMany?: ((files: File[]) => void) | undefined;
  onOpen: (photo: Photo) => void;
}

const tileClasses = 'bg-muted aspect-square w-full overflow-hidden rounded-md';

function PhotoThumbnail({
  photo,
  label,
  onOpen,
}: {
  photo: Photo;
  label: string;
  onOpen: (photo: Photo) => void;
}) {
  return (
    <button
      type="button"
      className={cn(
        tileClasses,
        'focus-visible:ring-ring relative block focus-visible:ring-2 focus-visible:outline-none'
      )}
      aria-label={`Ver foto: ${label}`}
      onClick={() => {
        onOpen(photo);
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- signed links from object storage, not optimizable by next/image */}
      <img
        src={photo.thumbnailUrl ?? photo.url}
        alt=""
        loading="lazy"
        className="h-full w-full object-cover"
      />
    </button>
  );
}

/** An empty shot: a dashed button that opens the camera or gallery and uploads into that slot. */
function EmptySlot({
  slot,
  onPick,
}: {
  slot: PhotoSlot;
  onPick?: ((files: File[]) => void) | undefined;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const label = photoSlotLabels[slot];
  const content = (
    <>
      <CameraIcon className="size-5" />
      <span className="text-xs">{label}</span>
    </>
  );
  const classes =
    'text-muted-foreground flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-md border border-dashed';

  if (!onPick) {
    return <div className={classes}>{content}</div>;
  }
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        aria-label={`Foto: ${label}`}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = '';
          if (files.length > 0) {
            onPick(files);
          }
        }}
      />
      <button
        type="button"
        className={cn(
          classes,
          'hover:bg-muted/50 focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none'
        )}
        onClick={() => inputRef.current?.click()}
      >
        {content}
      </button>
    </>
  );
}

/** Five guided shots with the ones still missing, and the rest of the photos below. */
export function OrderPhotosCard({
  photos,
  loadError,
  pendingUploads,
  onAddToSlot,
  onAddMany,
  onOpen,
}: OrderPhotosCardProps) {
  const { slots, others, filledCount } = arrangeOrderPhotos(photos);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle className="flex items-baseline gap-3">
          Fotos
          <span className="text-muted-foreground text-sm font-normal">
            {filledCount} de {photoSlots.length} tomas
          </span>
        </CardTitle>
        {onAddMany ? (
          <PhotoPickerButton
            label="Subir varias"
            isDisabled={Boolean(loadError)}
            onPick={onAddMany}
          />
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {loadError ? (
          <p className="text-destructive text-sm">{loadError}</p>
        ) : (
          <>
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {slots.map(({ slot, photo }) => (
                <li key={slot} className="flex flex-col gap-1">
                  {photo ? (
                    <PhotoThumbnail photo={photo} label={photoSlotLabels[slot]} onOpen={onOpen} />
                  ) : (
                    <EmptySlot
                      slot={slot}
                      onPick={
                        onAddToSlot
                          ? (files) => {
                              onAddToSlot(slot, files);
                            }
                          : undefined
                      }
                    />
                  )}
                  {photo ? (
                    <span className="text-muted-foreground text-center text-xs">
                      {photoSlotLabels[slot]}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
            {others.length > 0 || pendingUploads > 0 ? (
              <div className="flex flex-col gap-2">
                <p className="text-muted-foreground text-xs">Otras fotos</p>
                <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                  {others.map((photo, index) => (
                    <li key={photo.id}>
                      <PhotoThumbnail
                        photo={photo}
                        label={photo.caption ?? `foto ${String(index + 1)}`}
                        onOpen={onOpen}
                      />
                    </li>
                  ))}
                  {Array.from({ length: pendingUploads }, (_, index) => (
                    <li
                      key={`pending-${String(index)}`}
                      className={cn(
                        tileClasses,
                        'text-muted-foreground flex flex-col items-center justify-center gap-1 text-xs'
                      )}
                    >
                      <Spinner />
                      Subiendo…
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}
