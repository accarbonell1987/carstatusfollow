import { describe, expect, it } from 'vitest';

import {
  assignPhotoZone,
  describeZoneCounts,
  getZoneChoices,
  toggleSelectedPhoto,
} from './photo-zones';

import type { DamageZone } from '@/types/entities';

const item = (id: string, zone: DamageZone | null = null) => ({ id, zone });

describe('toggleSelectedPhoto', () => {
  it('selects a photo and unselects it on the second tap', () => {
    const once = toggleSelectedPhoto([], 'a');
    expect(once).toEqual(['a']);
    expect(toggleSelectedPhoto(once, 'b')).toEqual(['a', 'b']);
    expect(toggleSelectedPhoto(once, 'a')).toEqual([]);
  });
});

describe('assignPhotoZone', () => {
  it('gives the zone to every selected photo and leaves the rest as they were', () => {
    const items = [item('a'), item('b', 'hood'), item('c')];

    const result = assignPhotoZone(items, ['a', 'b'], 'front_right_door');

    expect(result).toEqual([
      item('a', 'front_right_door'),
      item('b', 'front_right_door'),
      item('c'),
    ]);
    expect(items[1]).toEqual(item('b', 'hood'));
  });

  it('clears the zone of the selected photos with null', () => {
    const result = assignPhotoZone([item('a', 'hood'), item('b', 'hood')], ['b'], null);

    expect(result).toEqual([item('a', 'hood'), item('b')]);
  });

  it('keeps extra fields of each item', () => {
    const result = assignPhotoZone([{ id: 'a', zone: null, previewUrl: 'blob:1' }], ['a'], 'roof');

    expect(result).toEqual([{ id: 'a', zone: 'roof', previewUrl: 'blob:1' }]);
  });
});

describe('describeZoneCounts', () => {
  it('counts the photos of each zone, in the order of the damage map', () => {
    const items = [
      item('1', 'front_left_door'),
      item('2', 'front_right_door'),
      item('3', 'hood'),
      item('4', 'front_right_door'),
      item('5', 'front_right_door'),
      item('6', 'front_left_door'),
      item('7', 'front_left_door'),
    ];

    expect(describeZoneCounts(items)).toEqual([
      'Capot (1)',
      'Puerta delantera izquierda (3)',
      'Puerta delantera derecha (3)',
    ]);
  });

  it('adds the photos with no zone once some have one', () => {
    expect(describeZoneCounts([item('1', 'hood'), item('2'), item('3')])).toEqual([
      'Capot (1)',
      'Sin zona (2)',
    ]);
  });

  it('says nothing while no photo has a zone', () => {
    expect(describeZoneCounts([item('1'), item('2')])).toEqual([]);
    expect(describeZoneCounts([])).toEqual([]);
  });
});

describe('getZoneChoices', () => {
  it('offers the zones of the silhouette of the vehicle type', () => {
    expect(getZoneChoices('motorcycle')).toContain('handlebar');
    expect(getZoneChoices('motorcycle')).not.toContain('hood');
    expect(getZoneChoices('bus')).toContain('cargo_left');
  });

  it('falls back to the car while the type is unknown', () => {
    expect(getZoneChoices(null)).toContain('hood');
    expect(getZoneChoices(undefined)).toEqual(getZoneChoices('car'));
  });
});
