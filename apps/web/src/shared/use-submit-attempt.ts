'use client';

import { useEffect, useState } from 'react';

import type { FieldErrors } from './form-validation';

/**
 * Field errors show only after the first submit; from then on they follow the form as it
 * changes. A submit with errors sends nothing and focuses the first missing field.
 */

export function useSubmitAttempt<T extends object>(open: boolean, errors: FieldErrors<T>) {
  const [tried, setTried] = useState(false);
  useEffect(() => {
    setTried(false);
  }, [open]);

  const submit = (
    form: HTMLFormElement,
    onSubmit: () => void,
    fieldIds: Partial<Record<keyof T, string>>
  ) => {
    setTried(true);
    const first = Object.keys(errors)[0] as keyof T | undefined;
    if (first !== undefined) {
      const id = fieldIds[first];
      const target = id ? document.getElementById(id) : null;
      if (target instanceof HTMLElement) target.focus();
      else form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    onSubmit();
  };

  return { errors: tried ? errors : ({} as FieldErrors<T>), submit };
}
