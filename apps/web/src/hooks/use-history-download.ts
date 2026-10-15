'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import { useDomainServices } from './use-domain-services';

import { getErrorMessage, saveFile } from '@/shared';

/** Downloads a vehicle's history PDF; the vehicle list and its order history both offer it. */
export function useHistoryDownload() {
  const { vehicles } = useDomainServices();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const download = async (vehicle: { id: string; plate: string | null }) => {
    setDownloadingId(vehicle.id);
    try {
      const file = await vehicles.downloadHistory(vehicle.id);
      saveFile(file, `historial-${vehicle.plate ?? vehicle.id}.pdf`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDownloadingId(null);
    }
  };

  return { download, downloadingId };
}
