'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import { createAutosaver, type AutosaveStatus } from '@/shared';

const AUTOSAVE_DELAY_MS = 800;

interface UseAutosaveOptions {
  /** Changes with every edit, so each one restarts the pause. */
  changeKey: string;
  /** There is something to save and it is valid. */
  isDirty: boolean;
  /** False when the person may not change the record: nothing is ever saved. */
  isEnabled: boolean;
  /** Saves the current edits; says whether it went through. */
  save: () => Promise<boolean>;
}

/**
 * Saves a form on its own once the person stops typing, and right away when they leave the
 * field or the tab (`flush`). Whatever is still waiting is saved when the screen goes away.
 */
export function useAutosave({ changeKey, isDirty, isEnabled, save }: UseAutosaveOptions) {
  const [status, setStatus] = useState<AutosaveStatus>('idle');
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  const autosaver = useMemo(
    () =>
      createAutosaver({
        delayMs: AUTOSAVE_DELAY_MS,
        save: () => saveRef.current(),
        onStatusChange: setStatus,
      }),
    []
  );

  useEffect(() => {
    if (isEnabled && isDirty) {
      autosaver.schedule();
    }
    // Only a new edit restarts the pause; the dirty flag turning off after a save must not.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
  }, [changeKey]);

  useEffect(
    () => () => {
      void autosaver.flush();
    },
    [autosaver]
  );

  return {
    status,
    flush: () => {
      void autosaver.flush();
    },
    retry: () => {
      void autosaver.retry();
    },
  };
}
