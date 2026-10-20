'use client';


import { useDomainServices } from './use-domain-services';
import { useFileDownload } from './use-file-download';

import { analytics } from '@/lib/analytics';

/** Downloads a vehicle's history PDF; the vehicle list and its order history both offer it. */
export function useHistoryDownload() {
  const { vehicles } = useDomainServices();
  return useFileDownload<{ id: string; plate: string | null }>(
    (vehicle) => {
      analytics.track('history_pdf_downloaded');
      return vehicles.downloadHistory(vehicle.id);
    },
    (vehicle) => `historial-${vehicle.plate ?? vehicle.id}.pdf`
  );
}
