import { damageSilhouetteOf, damageZoneLabels, damageZones, silhouetteZones } from './intake';

import type { DamageZone, VehicleType } from '@/types/entities';

/** What the zone sheet needs from a photo: who it is and the zone it was tagged with. */
export interface ZoneTagged {
  id: string;
  zone: DamageZone | null;
}

/** The zones offered for tagging: the ones of the damage map of this vehicle type. */
export function getZoneChoices(vehicleType: VehicleType | null | undefined): readonly DamageZone[] {
  return silhouetteZones[damageSilhouetteOf[vehicleType ?? 'car']];
}

/** Adds the photo to the selection, or takes it out when it was already there. */
export function toggleSelectedPhoto(selected: readonly string[], id: string): string[] {
  return selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id];
}

/** Tags every selected photo with `zone` (null clears it); the others are left as they are. */
export function assignPhotoZone<T extends ZoneTagged>(
  items: readonly T[],
  selected: readonly string[],
  zone: DamageZone | null
): T[] {
  return items.map((item) => (selected.includes(item.id) ? { ...item, zone } : item));
}

/**
 * "Puerta delantera derecha (3)" per tagged zone, in the order of the damage map, then the
 * photos left with no zone. Empty while nothing is tagged: there is nothing to summarize.
 */
export function describeZoneCounts(items: readonly ZoneTagged[]): string[] {
  const lines = damageZones.flatMap((zone) => {
    const count = items.filter((item) => item.zone === zone).length;
    return count > 0 ? [`${damageZoneLabels[zone]} (${String(count)})`] : [];
  });
  const untagged = items.filter((item) => item.zone === null).length;
  return lines.length > 0 && untagged > 0 ? [...lines, `Sin zona (${String(untagged)})`] : lines;
}
