import { describe, expect, it } from 'vitest';

import { DAMAGE_ZONES, normalizeDamageZones } from './service-order-intake.js';

describe('normalizeDamageZones', () => {
  it('keeps the list order, trims notes and keeps the first mark of a repeated zone', () => {
    const zones = normalizeDamageZones([
      { zone: 'trunk', note: ' Tapa rayada ' },
      { zone: 'hood', note: 'Abolladura' },
      { zone: 'trunk', note: 'otra' },
    ]);

    expect(zones).toEqual([
      { zone: 'hood', note: 'Abolladura' },
      { zone: 'trunk', note: 'Tapa rayada' },
    ]);
    expect(DAMAGE_ZONES.indexOf('hood')).toBeLessThan(DAMAGE_ZONES.indexOf('trunk'));
  });

  it('drops zones it does not know and anything that is not a mark', () => {
    expect(
      normalizeDamageZones([{ zone: 'wing', note: 'x' }, null, 'hood', { zone: 'roof' }])
    ).toEqual([{ zone: 'roof', note: '' }]);
  });

  it('cuts a note at the limit', () => {
    const [mark] = normalizeDamageZones([{ zone: 'roof', note: 'x'.repeat(300) }]);

    expect(mark?.note).toHaveLength(200);
  });

  it('reads anything but an array as no marks', () => {
    expect(normalizeDamageZones(null)).toEqual([]);
    expect(normalizeDamageZones({ zone: 'roof' })).toEqual([]);
  });
});
