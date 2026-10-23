import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createAutosaver, describeAutosaveStatus, type AutosaveStatus } from './autosave';

function setup(results: boolean[] = [true]) {
  const statuses: AutosaveStatus[] = [];
  const save = vi.fn<() => Promise<boolean>>();
  for (const result of results) {
    save.mockResolvedValueOnce(result);
  }
  save.mockResolvedValue(results.at(-1) ?? true);
  const autosaver = createAutosaver({
    delayMs: 800,
    save,
    onStatusChange: (status) => statuses.push(status),
  });
  return { autosaver, save, statuses };
}

describe('createAutosaver', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('saves once, 800 ms after the last change', async () => {
    const { autosaver, save, statuses } = setup();

    autosaver.schedule();
    await vi.advanceTimersByTimeAsync(500);
    autosaver.schedule();
    await vi.advanceTimersByTimeAsync(500);
    expect(save).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(300);
    expect(save).toHaveBeenCalledTimes(1);
    expect(statuses).toEqual(['pending', 'pending', 'saving', 'saved']);
  });

  it('flushes at once and leaves nothing to save later', async () => {
    const { autosaver, save } = setup();

    autosaver.schedule();
    await autosaver.flush();
    expect(save).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(2000);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('does not save on flush when nothing changed', async () => {
    const { autosaver, save } = setup();

    await autosaver.flush();
    expect(save).not.toHaveBeenCalled();
  });

  it('reports a failed save and saves again on retry', async () => {
    const { autosaver, save, statuses } = setup([false, true]);

    autosaver.schedule();
    await vi.advanceTimersByTimeAsync(800);
    expect(statuses.at(-1)).toBe('error');

    await autosaver.retry();
    expect(save).toHaveBeenCalledTimes(2);
    expect(statuses.at(-1)).toBe('saved');
  });

  it('treats a save that throws as a failed one', async () => {
    const statuses: AutosaveStatus[] = [];
    const autosaver = createAutosaver({
      delayMs: 800,
      save: () => Promise.reject(new Error('offline')),
      onStatusChange: (status) => statuses.push(status),
    });

    autosaver.schedule();
    await vi.advanceTimersByTimeAsync(800);
    expect(statuses.at(-1)).toBe('error');
  });

  it('runs again after the one in flight when something changed meanwhile', async () => {
    let release: (isOk: boolean) => void = () => undefined;
    const save = vi
      .fn<() => Promise<boolean>>()
      .mockImplementationOnce(
        () =>
          new Promise<boolean>((resolve) => {
            release = resolve;
          })
      )
      .mockResolvedValue(true);
    const autosaver = createAutosaver({ delayMs: 800, save, onStatusChange: () => undefined });

    autosaver.schedule();
    await vi.advanceTimersByTimeAsync(800);
    expect(save).toHaveBeenCalledTimes(1);

    autosaver.schedule();
    await vi.advanceTimersByTimeAsync(800);
    expect(save).toHaveBeenCalledTimes(1);

    release(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(save).toHaveBeenCalledTimes(2);
  });

  it('drops a pending save on cancel', async () => {
    const { autosaver, save, statuses } = setup();

    autosaver.schedule();
    autosaver.cancel();
    await vi.advanceTimersByTimeAsync(2000);

    expect(save).not.toHaveBeenCalled();
    expect(statuses.at(-1)).toBe('idle');
  });
});

describe('describeAutosaveStatus', () => {
  it('words each state for the line under the field', () => {
    expect(describeAutosaveStatus('idle')).toBeNull();
    expect(describeAutosaveStatus('pending')).toBe('Sin guardar…');
    expect(describeAutosaveStatus('saving')).toBe('Guardando…');
    expect(describeAutosaveStatus('saved')).toBe('Guardado');
    expect(describeAutosaveStatus('error')).toBe('No se pudo guardar');
  });
});
