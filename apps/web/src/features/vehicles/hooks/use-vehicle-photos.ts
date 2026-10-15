'use client';

import { useDomainServices } from '@/hooks/use-domain-services';
import { usePhotoGallery } from '@/hooks/use-photo-gallery';

/** A vehicle's own photos. The API refuses to remove the last one. */
export function useVehiclePhotos(vehicleId: string) {
  const { vehicles } = useDomainServices();
  return usePhotoGallery(vehicles, vehicleId);
}
