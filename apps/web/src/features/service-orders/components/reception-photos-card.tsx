import { Button, Card, CardContent, CardHeader, CardTitle, FieldDescription } from '@core/ui';
import { XIcon } from 'lucide-react';

import type { ReceptionPhoto } from '../reception';

import { damageZoneLabels } from '@/shared';
import { PhotoPickerButton } from '@/shared/components';

interface ReceptionPhotosCardProps {
  photos: readonly ReceptionPhoto[];
  maxPhotos: number;
  isDisabled: boolean;
  onAdd: (files: File[]) => void;
  onRemove: (id: string) => void;
}

/** How the vehicle came in, in pictures: they go to the order when it opens. */
export function ReceptionPhotosCard({
  photos,
  maxPhotos,
  isDisabled,
  onAdd,
  onRemove,
}: ReceptionPhotosCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle className="text-base">Fotos de cómo entra</CardTitle>
        {photos.length < maxPhotos ? (
          <PhotoPickerButton label="Sacar foto" isDisabled={isDisabled} onPick={onAdd} />
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {photos.length > 0 ? (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {photos.map((photo, index) => (
              <li key={photo.id} className="flex flex-col gap-1">
                <div className="bg-muted relative aspect-[4/3] overflow-hidden rounded-md border">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a local preview */}
                  <img src={photo.previewUrl} alt="" className="size-full object-cover" />
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon-sm"
                    className="absolute top-1 right-1"
                    aria-label={`Quitar la foto ${String(index + 1)}`}
                    disabled={isDisabled}
                    onClick={() => {
                      onRemove(photo.id);
                    }}
                  >
                    <XIcon />
                  </Button>
                </div>
                {photo.zone ? (
                  <span
                    className="text-muted-foreground text-center text-xs"
                    data-slot="photo-zone"
                  >
                    {damageZoneLabels[photo.zone]}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
        <FieldDescription>
          Máximo {maxPhotos} fotos ({photos.length}/{maxPhotos}). Opcionales: frente, golpes,
          tablero. Al sumarlas podés marcar qué parte del vehículo muestra cada una. La IA mira las
          primeras 10.
        </FieldDescription>
      </CardContent>
    </Card>
  );
}
