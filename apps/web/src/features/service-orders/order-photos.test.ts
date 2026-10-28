import { describe, expect, it } from 'vitest';

import { arrangeOrderPhotos, photoSlotLabels } from './order-photos';

import type { Photo, PhotoSlot } from '@/types/entities';

const photo = (
  id: string,
  slot: PhotoSlot | null,
  createdAt = '2026-10-22T10:00:00.000Z',
  zone: Photo['zone'] = null
): Photo => ({
  id,
  contentType: 'image/jpeg',
  sizeBytes: 1,
  caption: null,
  isCover: false,
  slot,
  zone,
  url: `https://files/${id}`,
  thumbnailUrl: null,
  createdAt,
});

describe('arrangeOrderPhotos', () => {
  it('lists the five suggested shots in order, empty ones included', () => {
    const { slots, filledCount } = arrangeOrderPhotos([]);

    expect(slots.map((entry) => entry.slot)).toEqual([
      'front',
      'rear',
      'left',
      'right',
      'dashboard',
    ]);
    expect(slots.every((entry) => entry.photo === null)).toBe(true);
    expect(filledCount).toBe(0);
  });

  it('puts each photo in its slot and counts the slots covered', () => {
    const { slots, others, filledCount } = arrangeOrderPhotos([
      photo('a', 'front'),
      photo('b', 'dashboard'),
      photo('c', null),
    ]);

    expect(slots.find((entry) => entry.slot === 'front')?.photo?.id).toBe('a');
    expect(slots.find((entry) => entry.slot === 'dashboard')?.photo?.id).toBe('b');
    expect(slots.find((entry) => entry.slot === 'rear')?.photo).toBeNull();
    expect(others.map((entry) => entry.id)).toEqual(['c']);
    expect(filledCount).toBe(2);
  });

  it('shows the newest photo of a slot and sends the older ones to the grid below', () => {
    const { slots, others, filledCount } = arrangeOrderPhotos([
      photo('old', 'left', '2026-10-22T10:00:00.000Z'),
      photo('new', 'left', '2026-10-22T11:00:00.000Z'),
    ]);

    expect(slots.find((entry) => entry.slot === 'left')?.photo?.id).toBe('new');
    expect(others.map((entry) => entry.id)).toEqual(['old']);
    expect(filledCount).toBe(1);
  });

  it('names the slots the way the front desk says them', () => {
    expect(photoSlotLabels).toEqual({
      front: 'Frente',
      rear: 'Trasera',
      left: 'Lateral izq.',
      right: 'Lateral der.',
      dashboard: 'Tablero',
    });
  });
});
