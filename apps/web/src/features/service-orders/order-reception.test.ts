import { describe, expect, it } from 'vitest';

import { isReceptionCompact, summarizeReception } from './order-reception';

import type { ServiceOrderIntake } from '@/types/entities';

const intake = (overrides: Partial<ServiceOrderIntake>): ServiceOrderIntake => ({
  fuelLevel: null,
  priorDamage: null,
  damageZones: [],
  belongings: null,
  warningLights: [],
  observations: null,
  transcript: null,
  source: 'manual',
  updatedBy: null,
  updatedAt: '2026-10-22T10:00:00.000Z',
  ...overrides,
});

describe('summarizeReception', () => {
  it('has nothing to say before the reception was written down', () => {
    expect(summarizeReception(null)).toEqual({
      isRecorded: false,
      fuelLabel: null,
      lightsCount: 0,
      damageCount: 0,
    });
  });

  it('reads the fuel level, the lights on and whether damage was noted', () => {
    expect(
      summarizeReception(
        intake({
          fuelLevel: 'three_quarters',
          warningLights: ['oil', 'abs'],
          priorDamage: 'Raspón',
        })
      )
    ).toEqual({ isRecorded: true, fuelLabel: '3/4', lightsCount: 2, damageCount: 1 });
  });
});

describe('summarizeReception damage', () => {
  it('counts the marked zones, and falls back to the old free text', () => {
    const zones = [
      { zone: 'hood' as const, note: '' },
      { zone: 'trunk' as const, note: 'Raspón' },
    ];
    expect(summarizeReception(intake({ damageZones: zones, priorDamage: 'x' })).damageCount).toBe(
      2
    );
    expect(summarizeReception(intake({ priorDamage: ' Raspón ' })).damageCount).toBe(1);
    expect(summarizeReception(intake({ priorDamage: '  ' })).damageCount).toBe(0);
  });
});

describe('isReceptionCompact', () => {
  it('opens the editor while the vehicle was just received or nothing was written down', () => {
    expect(isReceptionCompact('received', true)).toBe(false);
    expect(isReceptionCompact('in_progress', false)).toBe(false);
  });

  it('shows the summary once the order moved on and there is a record', () => {
    expect(isReceptionCompact('in_progress', true)).toBe(true);
    expect(isReceptionCompact('delivered', true)).toBe(true);
  });
});
