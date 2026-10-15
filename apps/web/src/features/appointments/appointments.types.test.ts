import { describe, expect, it } from 'vitest';

import { describePreferred, initialConfirmation, toScheduledAt } from './appointments.types';

describe('describePreferred', () => {
  it('names the day and the part of it the customer asked for', () => {
    expect(describePreferred({ preferredDate: '2026-10-20', preferredSlot: 'afternoon' })).toBe(
      'mar, 20 oct · tarde'
    );
  });
});

describe('initialConfirmation', () => {
  it('starts a request on the day asked for at the usual time', () => {
    expect(
      initialConfirmation({
        scheduledAt: null,
        preferredDate: '2026-10-20',
        preferredSlot: 'morning',
      })
    ).toEqual({ date: '2026-10-20', time: '09:00' });
  });

  it('starts a confirmed visit at the time already given', () => {
    const scheduledAt = toScheduledAt('2026-10-21', '16:30');

    expect(
      initialConfirmation({ scheduledAt, preferredDate: '2026-10-20', preferredSlot: 'morning' })
    ).toEqual({ date: '2026-10-21', time: '16:30' });
  });
});
