import { describe, expect, it, vi } from 'vitest';

import { UsageInMemoryRepository } from '../repositories/usage/index.js';

import { UsageService } from './usage.service.js';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('UsageService.trackActivity', () => {
  it('writes a person once a day however many requests they make', async () => {
    let now = new Date('2026-10-20T10:00:00Z');
    const repository = new UsageInMemoryRepository();
    const markActive = vi.spyOn(repository, 'markActive');
    const service = new UsageService(repository, { now: () => now });

    service.trackActivity('shop-1', 'staff', 'user-1');
    service.trackActivity('shop-1', 'staff', 'user-1');
    service.trackActivity('shop-1', 'customer', 'user-1');
    now = new Date('2026-10-21T00:05:00Z');
    service.trackActivity('shop-1', 'staff', 'user-1');
    await flush();

    expect(markActive).toHaveBeenCalledTimes(3);
    expect(repository.marks.map(({ actorKind, day }) => `${actorKind} ${day}`)).toEqual([
      'staff 2026-10-20',
      'customer 2026-10-20',
      'staff 2026-10-21',
    ]);
  });

  it('never throws to the request and tries again after a failed write', async () => {
    const repository = new UsageInMemoryRepository();
    const onError = vi.fn();
    vi.spyOn(repository, 'markActive').mockRejectedValueOnce(new Error('database down'));
    const service = new UsageService(repository, { onError });

    expect(() => {
      service.trackActivity('shop-1', 'staff', 'user-1');
    }).not.toThrow();
    await flush();
    service.trackActivity('shop-1', 'staff', 'user-1');
    await flush();

    expect(onError).toHaveBeenCalledTimes(1);
    expect(repository.marks).toHaveLength(1);
  });
});
