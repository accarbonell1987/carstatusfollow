import { describe, expect, it } from 'vitest';

import { toDamageZone } from './photo.js';
import { DAMAGE_ZONES } from './service-order-intake.js';

describe('toDamageZone', () => {
  it('reads every known zone as itself', () => {
    expect(DAMAGE_ZONES.map(toDamageZone)).toEqual([...DAMAGE_ZONES]);
  });

  it('reads anything stored that is not a zone as no zone', () => {
    expect(toDamageZone(null)).toBeNull();
    expect(toDamageZone('')).toBeNull();
    expect(toDamageZone('engine_bay')).toBeNull();
  });
});
