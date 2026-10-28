'use client';

import { Badge, Button, cn, FieldDescription, FieldError, FieldLabel } from '@core/ui';
import { StarIcon, XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { PhotoPickerButton } from '@/shared/components';

interface VehiclePhotosFieldProps {
  files: File[];
  error?: string | undefined;
  maxFiles: number;
  isDisabled: boolean;
  onChange: (files: File[]) => void;
}

/** Local previews of picked files, released when the files change or the form closes. */
function usePreviewUrls(files: File[]): string[] {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const created = files.map((file) => URL.createObjectURL(file));
    setUrls(created);
    return () => {
      created.forEach((url) => {
        URL.revokeObjectURL(url);
      });
    };
  }, [files]);
  return urls;
}

/**
 * The photos a vehicle is registered with: at least one, picked before saving. The first one
 * is the cover lists and the customer portal show; the star moves another one to its place.
 */
export function VehiclePhotosField({
  files,
  error,
  maxFiles,
  isDisabled,
  onChange,
}: VehiclePhotosFieldProps) {
  const previews = usePreviewUrls(files);
  const isFull = files.length >= maxFiles;

  return (
    <div
      id="vehicle-photos"
      tabIndex={-1}
      aria-invalid={!!error}
      className={cn('flex flex-col gap-2 rounded-md', error && 'border-destructive border p-2')}
    >
      <div className="flex items-center justify-between gap-4">
        <FieldLabel required>Fotos</FieldLabel>
        <PhotoPickerButton
          label="Agregar fotos"
          isDisabled={isDisabled || isFull}
          onPick={(picked) => {
            onChange([...files, ...picked].slice(0, maxFiles));
          }}
        />
      </div>
      <FieldDescription>
        Máximo {String(maxFiles)} fotos ({String(files.length)}/{String(maxFiles)}).
      </FieldDescription>
      <FieldError>{error}</FieldError>
      <FieldDescription>
        {files.length === 0
          ? 'Hace falta al menos una. El frente con la patente ayuda a reconocerlo.'
          : `${String(files.length)} de ${String(maxFiles)} como máximo. La portada es la que se ve en las listas y en el portal del cliente: tocá la estrella para elegir otra.`}
      </FieldDescription>
      {files.length > 0 ? (
        <ul className="grid grid-cols-3 gap-2">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${String(file.lastModified)}-${String(index)}`}
              className={cn(
                'bg-muted relative aspect-square overflow-hidden rounded-md',
                index === 0 && 'ring-primary ring-2 ring-offset-2'
              )}
            >
              {previews[index] ? (
                // eslint-disable-next-line @next/next/no-img-element -- a local preview, not a hosted image
                <img src={previews[index]} alt="" className="h-full w-full object-cover" />
              ) : null}
              {index === 0 ? (
                <Badge className="absolute bottom-1 left-1 gap-1">
                  <StarIcon className="fill-current" />
                  Portada
                </Badge>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  size="icon-sm"
                  className="absolute top-1 left-1"
                  aria-label={`Usar la foto ${String(index + 1)} como portada`}
                  title="Usar como portada"
                  disabled={isDisabled}
                  onClick={() => {
                    onChange([file, ...files.filter((_, position) => position !== index)]);
                  }}
                >
                  <StarIcon />
                </Button>
              )}
              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                className="absolute top-1 right-1"
                aria-label={`Quitar foto ${String(index + 1)}`}
                disabled={isDisabled}
                onClick={() => {
                  onChange(files.filter((_, position) => position !== index));
                }}
              >
                <XIcon />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
