import { describe, expect, it } from 'vitest';

import { buildAppointmentDays, formatShortDay } from './appointment-days';

describe('appointment days', () => {
  it('lists the next days without Sundays', () => {
    // 2026-10-24 is a Saturday, 2026-10-25 a Sunday.
    const days = buildAppointmentDays('2026-10-24', '2026-12-22', 3);
    expect(days.map((day) => day.date)).toEqual(['2026-10-24', '2026-10-26', '2026-10-27']);
    expect(days[0]?.day).toBe('24');
    expect(days[0]?.weekday).toMatch(/^sáb/);
  });

  it('stops at the last day the shop takes', () => {
    expect(buildAppointmentDays('2026-10-26', '2026-10-27', 10)).toHaveLength(2);
  });

  it('formats a short day', () => {
    expect(formatShortDay('2026-12-22')).toBe('22 dic');
  });
});
