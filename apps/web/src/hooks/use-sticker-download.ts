'use client';

import { useDomainServices } from './use-domain-services';
import { useFileDownload } from './use-file-download';

/** Downloads the QR sticker that takes a vehicle's owner to the customer portal. */
export function useStickerDownload() {
  const { vehicles } = useDomainServices();
  return useFileDownload<{ id: string; plate: string | null }>(
    (vehicle) => vehicles.downloadSticker(vehicle.id),
    (vehicle) => `etiqueta-${vehicle.plate ?? vehicle.id}.pdf`
  );
}
