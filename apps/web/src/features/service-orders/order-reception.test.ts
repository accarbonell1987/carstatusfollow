import { describe, expect, it } from 'vitest';

import { summarizeReception } from './order-reception';

import type { ServiceOrderIntake } from '@/types/entities';

const intake = (overrides: Partial<ServiceOrderIntake>): ServiceOrderIntake => ({
  fuelLevel: null,
  priorDamage: null,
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
