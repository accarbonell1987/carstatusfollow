import type { DamageZone, Photo, PhotoSlot } from '@/types/entities';

/** A picked file with the zone it was tagged with (null: none). */
export interface TaggedFile {
  file: File;
  zone: DamageZone | null;
}

/** The shots a front desk takes when the vehicle comes in, in the order they are asked for. */
export const photoSlots: readonly PhotoSlot[] = ['front', 'rear', 'left', 'right', 'dashboard'];

export const photoSlotLabels: Record<PhotoSlot, string> = {
  front: 'Frente',
  rear: 'Trasera',
  left: 'Lateral izq.',
  right: 'Lateral der.',
  dashboard: 'Tablero',
};

export interface OrderPhotoSlot {
  slot: PhotoSlot;
  photo: Photo | null;
}

export interface OrderPhotoLayout {
  slots: OrderPhotoSlot[];
  /** Photos without a slot, and older ones of a slot that has a newer photo. */
  others: Photo[];
  filledCount: number;
}

/** Each slot with the newest photo tagged to it; everything else goes to the grid below. */
export function arrangeOrderPhotos(photos: readonly Photo[]): OrderPhotoLayout {
  const newestFirst = [...photos].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const shown = new Set<string>();
  const slots = photoSlots.map((slot): OrderPhotoSlot => {
    const photo = newestFirst.find((candidate) => candidate.slot === slot) ?? null;
    if (photo) {
      shown.add(photo.id);
    }
    return { slot, photo };
  });
  return {
    slots,
    others: photos.filter((photo) => !shown.has(photo.id)),
    filledCount: slots.filter((entry) => entry.photo !== null).length,
  };
}
