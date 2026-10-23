import { describe, expect, it } from 'vitest';

import {
  countActiveFilters,
  EMPTY_HISTORY_FILTERS,
  toVehicleFilters,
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
