'use client';

import { useEffect, useState } from 'react';

import { useDomainServices } from '@/hooks/use-domain-services';
import type { Vehicle } from '@/types/entities';

/**
 * The order's vehicle in full: the order only carries make, model and plate, and the damage
 * map needs its type to draw the right silhouette. Null until it loads, or when it cannot.
 */
export function useOrderVehicle(vehicleId: string | undefined): Vehicle | null {
  const { vehicles } = useDomainServices();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);

  useEffect(() => {
    if (!vehicleId) {
      return;
    }
    let isCurrent = true;
    vehicles
      .getById(vehicleId)
      .then((found) => {
        if (isCurrent) {
          setVehicle(found);
        }
      })
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [vehicles, vehicleId]);

  return vehicle;
}
