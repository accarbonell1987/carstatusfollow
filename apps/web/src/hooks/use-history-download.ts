'use client';

import { useDomainServices } from './use-domain-services';
import { useFileDownload } from './use-file-download';

/** Downloads a vehicle's history PDF; the vehicle list and its order history both offer it. */
export function useHistoryDownload() {
  const { vehicles } = useDomainServices();
  return useFileDownload<{ id: string; plate: string | null }>(
    (vehicle) => vehicles.downloadHistory(vehicle.id),
    (vehicle) => `historial-${vehicle.plate ?? vehicle.id}.pdf`
  );
}
