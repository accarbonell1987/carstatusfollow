export type AutosaveStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'error';

interface AutosaverOptions {
  /** How long typing has to pause before it saves. */
  delayMs: number;
  /** Saves whatever is current and says whether it went through. */
  save: () => Promise<boolean>;
  onStatusChange: (status: AutosaveStatus) => void;
}

export interface Autosaver {
  /** A change was made: save after the pause, restarting it with every new change. */
  schedule: () => void;
  /** Save now if a change is waiting (leaving the field or the tab). */
  flush: () => Promise<void>;
  /** Save again after a failure. */
  retry: () => Promise<void>;
  /** Forget a waiting change. */
  cancel: () => void;
}

/**
 * Debounced autosave as plain logic, so the timing is tested without a screen. One save runs
 * at a time; a change that lands while it runs saves right after, so the last thing typed is
 * never lost.
 */
export function createAutosaver({ delayMs, save, onStatusChange }: AutosaverOptions): Autosaver {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let isRunning = false;
  let isQueued = false;

  const run = async (): Promise<void> => {
    if (isRunning) {
      isQueued = true;
      return;
    }
    isRunning = true;
    onStatusChange('saving');
    let isOk = false;
    try {
      isOk = await save();
    } catch {
      isOk = false;
    }
    isRunning = false;
    if (isQueued) {
      isQueued = false;
      await run();
      return;
    }
    if (timer !== null) {
      onStatusChange('pending');
    } else {
      onStatusChange(isOk ? 'saved' : 'error');
    }
  };

  const clearTimer = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  return {
    schedule: () => {
      clearTimer();
      onStatusChange('pending');
      timer = setTimeout(() => {
        timer = null;
        void run();
      }, delayMs);
    },
    flush: async () => {
      if (timer === null) {
        return;
      }
      clearTimer();
      await run();
    },
    retry: async () => {
      clearTimer();
      await run();
    },
    cancel: () => {
      clearTimer();
      if (!isRunning) {
        onStatusChange('idle');
      }
    },
  };
}

/** The words for the line next to the field; null when there is nothing to say. */
export function describeAutosaveStatus(status: AutosaveStatus): string | null {
  const labels: Record<AutosaveStatus, string | null> = {
    idle: null,
    pending: 'Sin guardar…',
    saving: 'Guardando…',
    saved: 'Guardado',
    error: 'No se pudo guardar',
  };
  return labels[status];
}
