'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@core/ui';
import { StarIcon, Trash2Icon, XIcon } from 'lucide-react';
import { useState } from 'react';

import type { Photo } from '@/types/entities';

interface PhotoViewerDialogProps {
  photo: Photo | null;
  /** The title when the photo has no caption: "Foto de la orden", "Foto del vehículo". */
  fallbackTitle: string;
  canRemove: boolean;
  isRemoving: boolean;
  onRemove: (photo: Photo) => void;
  onClose: () => void;
  /** Vehicle photos only: makes the photo the vehicle's cover. */
  onSetCover?: ((photo: Photo) => void) | undefined;
  isSettingCover?: boolean | undefined;
}

const dateFormat = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeStyle: 'short' });

/** One photo at full size; removing asks once more, since the file goes too. */
export function PhotoViewerDialog({
  photo,
  fallbackTitle,
  canRemove,
  isRemoving,
  onRemove,
  onClose,
  onSetCover,
  isSettingCover = false,
}: PhotoViewerDialogProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const canSetCover = onSetCover !== undefined && photo !== null && !photo.isCover;

  return (
    <Dialog
      open={photo !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          setIsConfirming(false);
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-3xl">
        <DialogTitle>{photo?.caption ?? fallbackTitle}</DialogTitle>
        <DialogDescription>
          {photo ? `Subida el ${dateFormat.format(new Date(photo.createdAt))}` : ''}
        </DialogDescription>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- signed links from object storage
          <img
            src={photo.url}
            alt={photo.caption ?? fallbackTitle}
            className="max-h-[70vh] w-full rounded-md object-contain"
          />
        ) : null}
        {photo?.isCover && onSetCover ? (
          <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
            <StarIcon className="fill-primary text-primary size-4" />
            Es la portada: la que se ve en las listas y en el portal del cliente.
          </p>
        ) : null}
        {(canRemove || canSetCover) && photo ? (
          <DialogFooter className="items-center gap-2">
            {canSetCover && !isConfirming ? (
              <Button
                variant="outline"
                disabled={isSettingCover}
                onClick={() => {
                  onSetCover(photo);
                }}
              >
                <StarIcon />
                Usar como portada
              </Button>
            ) : null}
            {!canRemove ? null : isConfirming ? (
              <>
                <span className="text-sm">¿Borrar esta foto? No se puede deshacer.</span>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsConfirming(false);
                  }}
                >
                  <XIcon />
                  Cancelar
                </Button>
                <Button
                  variant="destructive"
                  disabled={isRemoving}
                  onClick={() => {
                    onRemove(photo);
                  }}
                >
                  <Trash2Icon />
                  Borrar
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                className="text-destructive"
                onClick={() => {
                  setIsConfirming(true);
                }}
              >
                <Trash2Icon />
                Borrar foto
              </Button>
            )}
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
