'use client';

import { useEffect, useState } from 'react';

import type { PortalVehicleDetail } from '../portal.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';

/** One of the customer's vehicles with its visits and upcoming services. */
export function usePortalVehicle(vehicleId: string) {
  const { portal } = useDomainServices();
  const [detail, setDetail] = useState<PortalVehicleDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    const load = async () => {
      try {
        const loaded = await portal.getVehicle(vehicleId);
        if (isCurrent) {
          setDetail(loaded);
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

  return { detail, loadError };
}
