import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { debounce, formatDate, safeJsonParse } from './index';

describe('formatDate', () => {
  it('formats using the requested locale', () => {
    expect(formatDate(new Date('2026-08-11T12:00:00Z'), 'en-US')).toBe('August 11, 2026');
  });
});

describe('safeJsonParse', () => {
  it('parses valid JSON', () => {
    expect(safeJsonParse('{"a":1}', {})).toEqual({ a: 1 });
  });

  it('returns the fallback instead of throwing on malformed input', () => {
    // The point of this helper: callers must never need a try/catch.
    expect(safeJsonParse('not json', { fallback: true })).toEqual({ fallback: true });
  });
});

describe('debounce', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('runs once with the arguments of the last call in the window', () => {
    const spy = vi.fn();
    const debounced = debounce(spy, 100);

    debounced('first');
    debounced('second');
    vi.advanceTimersByTime(100);

    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('second');
  });

  it('does not fire before the delay elapses', () => {
    const spy = vi.fn();
    const debounced = debounce(spy, 100);

    debounced();
    vi.advanceTimersByTime(99);

    expect(spy).not.toHaveBeenCalled();
  });
});
