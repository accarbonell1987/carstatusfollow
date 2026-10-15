'use client';

import { useDomainServices } from '@/hooks/use-domain-services';
import { usePhotoGallery } from '@/hooks/use-photo-gallery';

/** An order's photos: loading, uploading several at once, and removing one. */
export function useOrderPhotos(orderId: string) {
  const { serviceOrders } = useDomainServices();
  return usePhotoGallery(serviceOrders, orderId);
}
