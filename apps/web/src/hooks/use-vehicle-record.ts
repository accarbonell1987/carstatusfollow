'use client';

import { useEffect, useState } from 'react';

import { useDomainServices } from '@/hooks/use-domain-services';
import type { Vehicle } from '@/types/entities';

/**
 * A vehicle in full, for pages that only carry its make, model and plate (an order, a repair):
 * its type, year, color and km. Null until it loads, or when it cannot.
 */
export function useVehicleRecord(vehicleId: string | undefined): Vehicle | null {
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
