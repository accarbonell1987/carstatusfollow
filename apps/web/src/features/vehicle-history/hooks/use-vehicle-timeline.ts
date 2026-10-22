'use client';

import { useEffect, useState } from 'react';

import type { Vehicle, VehicleTimeline } from '../vehicle-history.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';

/** One vehicle and everything that happened to it in the shop. */
export function useVehicleTimeline(vehicleId: string) {
  const { vehicles } = useDomainServices();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [timeline, setTimeline] = useState<VehicleTimeline | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    Promise.all([vehicles.getById(vehicleId), vehicles.getTimeline(vehicleId)])
      .then(([loadedVehicle, loadedTimeline]) => {
        if (isCurrent) {
          setVehicle(loadedVehicle);
          setTimeline(loadedTimeline);
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setLoadError(getErrorMessage(error));
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [vehicles, vehicleId]);

  return { vehicle, timeline, loadError };
}
