'use client';

import { Button } from '@core/ui';
import { CameraIcon } from 'lucide-react';
import { useRef } from 'react';

interface PhotoPickerButtonProps {
  label: string;
  isDisabled?: boolean | undefined;
  onPick: (files: File[]) => void;
}

/**
 * Picks one or more images. On a phone the system sheet offers the camera as well as the
 * gallery; on a computer it is the file dialog.
 */
export function PhotoPickerButton({ label, isDisabled, onPick }: PhotoPickerButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        aria-label={label}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          // Clearing lets the same file be picked again after a failed upload.
          event.target.value = '';
          if (files.length > 0) {
            onPick(files);
          }
        }}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isDisabled}
        onClick={() => inputRef.current?.click()}
      >
        <CameraIcon />
        {label}
      </Button>
    </>
  );
}
