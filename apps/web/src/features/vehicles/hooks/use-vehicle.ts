'use client';

import { useEffect, useState } from 'react';

import type { Vehicle } from '../vehicles.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';

/** One vehicle, for its own page. */
export function useVehicle(id: string) {
  const { vehicles } = useDomainServices();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    const load = async () => {
      try {
        const loaded = await vehicles.getById(id);
        if (isCurrent) {
          setVehicle(loaded);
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
  }, [vehicles, id]);

  return { vehicle, loadError };
}
