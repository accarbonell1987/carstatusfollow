import { describe, expect, it } from 'vitest';

import {
  countActiveFilters,
  EMPTY_HISTORY_FILTERS,
  toTimelineEvents,
  toVehicleFilters,
  type VehicleTimeline,
} from './vehicle-history.types';

const now = new Date('2026-10-22T12:00:00Z');

describe('toVehicleFilters', () => {
  it('sends only the filters that narrow the list', () => {
    expect(toVehicleFilters(EMPTY_HISTORY_FILTERS, now)).toEqual({});
    expect(
      toVehicleFilters(
        {
          type: 'truck',
          yearMin: '2010',
          yearMax: 'nuevo',
          odometerMin: '',
          odometerMax: '150.000',
          lastVisit: '30',
        },
        now
      )
    ).toEqual({
      type: 'truck',
      yearMin: 2010,
      odometerMax: 150000,
      visitedSince: '2026-09-22T12:00:00.000Z',
    });
  });

  it('counts the active filters for the button', () => {
    expect(countActiveFilters({ ...EMPTY_HISTORY_FILTERS, yearMin: '2015', type: 'car' })).toBe(2);
  });
});

describe('toTimelineEvents', () => {
  const timeline = {
    orders: [
      { id: 'o-new', openedAt: '2026-10-01T10:00:00Z' },
      { id: 'o-old', openedAt: '2024-01-01T10:00:00Z' },
    ],
    repairs: [{ id: 'r-1', startedAt: '2026-06-01T10:00:00Z' }],
    upcoming: null,
    totals: {},
    supplies: [],
  } as unknown as VehicleTimeline;

  const ids = (events: ReturnType<typeof toTimelineEvents>) =>
    events.map((event) => (event.kind === 'order' ? event.order.id : event.repair.id));

  it('mixes orders and repairs newest first', () => {
    expect(ids(toTimelineEvents(timeline, 'all', 'all', now))).toEqual(['o-new', 'r-1', 'o-old']);
  });

  it('narrows by kind and by period', () => {
    expect(ids(toTimelineEvents(timeline, 'orders', 'all', now))).toEqual(['o-new', 'o-old']);
    expect(ids(toTimelineEvents(timeline, 'all', '365', now))).toEqual(['o-new', 'r-1']);
    expect(ids(toTimelineEvents({ ...timeline, repairs: null }, 'repairs', 'all', now))).toEqual(
      []
    );
  });
});
