import { describe, expect, it } from 'vitest';

import { bookingWindow, startOfDayIn } from './appointment.js';

describe('startOfDayIn', () => {
  it('finds when a day starts west of UTC', () => {
    expect(startOfDayIn('2026-10-15', 'America/Argentina/Buenos_Aires').toISOString()).toBe(
      '2026-10-15T03:00:00.000Z'
    );
  });

  it('finds when a day starts east of UTC', () => {
    expect(startOfDayIn('2026-10-15', 'Europe/Madrid').toISOString()).toBe(
      '2026-10-14T22:00:00.000Z'
    );
  });
});

describe('bookingWindow', () => {
  it('runs from tomorrow across month ends', () => {
    expect(bookingWindow('2026-12-31')).toEqual({
      earliestDate: '2027-01-01',
      latestDate: '2027-03-01',
    });
  });
});
