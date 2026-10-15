'use client';

import { useEffect, useState } from 'react';

import type { Photo } from '../portal.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';

/** The photos the shop took of the customer's vehicle when it was registered. */
export function usePortalVehiclePhotos(vehicleId: string) {
  const { portal } = useDomainServices();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    const load = async () => {
      try {
        const loaded = await portal.listVehiclePhotos(vehicleId);
        if (isCurrent) {
          setPhotos(loaded);
        }
      } catch (error) {
        if (isCurrent) {
          setLoadError(getErrorMessage(error));
        }
      }
    };
    void load();
    return () => {
      isCurrent = false;
    };
  }, [portal, vehicleId]);

  return { photos, loadError };
}
