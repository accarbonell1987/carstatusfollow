'use client';

import { Button, FieldDescription, FieldLabel } from '@core/ui';
import { XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { PhotoPickerButton } from '@/shared/components';

interface VehiclePhotosFieldProps {
  files: File[];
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

/** The photos a vehicle is registered with: at least one, picked before saving. */
export function VehiclePhotosField({
  files,
  maxFiles,
  isDisabled,
  onChange,
}: VehiclePhotosFieldProps) {
  const previews = usePreviewUrls(files);
  const isFull = files.length >= maxFiles;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        <FieldLabel>Fotos</FieldLabel>
        <PhotoPickerButton
          label="Agregar fotos"
          isDisabled={isDisabled || isFull}
          onPick={(picked) => {
            onChange([...files, ...picked].slice(0, maxFiles));
          }}
        />
      </div>
      <FieldDescription>
        {files.length === 0
          ? 'Hace falta al menos una. El frente con la patente ayuda a reconocerlo.'
          : `${String(files.length)} de ${String(maxFiles)} como máximo.`}
      </FieldDescription>
      {files.length > 0 ? (
        <ul className="grid grid-cols-4 gap-2">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${String(file.lastModified)}-${String(index)}`}
              className="bg-muted relative aspect-square overflow-hidden rounded-md"
            >
              {previews[index] ? (
                // eslint-disable-next-line @next/next/no-img-element -- a local preview, not a hosted image
                <img src={previews[index]} alt="" className="h-full w-full object-cover" />
              ) : null}
              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="absolute top-1 right-1 h-6 w-6"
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
