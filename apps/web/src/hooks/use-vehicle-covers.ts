'use client';

import { useEffect, useState } from 'react';

import { useDomainServices } from '@/hooks/use-domain-services';

/**
 * The cover link of each vehicle in a list, by vehicle id, asked for in one request. A
 * missing cover just shows the icon, so a failure is left quiet.
 */
export function useVehicleCovers(vehicleIds: string[]): Record<string, string> {
  const { vehicles } = useDomainServices();
  const [covers, setCovers] = useState<Record<string, string>>({});
  const key = [...new Set(vehicleIds)].sort().join(',');

  useEffect(() => {
    if (key === '') {
      return;
    }
    let isCurrent = true;
    vehicles
      .covers(key.split(','))
      .then((found) => {
        if (isCurrent) {
          setCovers((current) => ({ ...current, ...found }));
        }
      })
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [vehicles, key]);

  return covers;
}
