'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import type { TaggedFile } from '../order-photos';

import { useDomainServices } from '@/hooks/use-domain-services';
import { usePhotoGallery } from '@/hooks/use-photo-gallery';
import { getErrorMessage, preparePhoto } from '@/shared';

/** An order's photos: loading, uploading several at once (with their zones) and removing one. */
export function useOrderPhotos(orderId: string) {
  const { serviceOrders } = useDomainServices();
  const gallery = usePhotoGallery(serviceOrders, orderId);
  const { setPhotos } = gallery;
  const [pendingTagged, setPendingTagged] = useState(0);

  /** One request per photo, like the gallery's upload, each with its own zone. */
  const uploadTagged = async (items: TaggedFile[]) => {
    setPendingTagged((count) => count + items.length);
    let saved = 0;
    for (const { file, zone } of items) {
      try {
        const photo = await serviceOrders.uploadPhoto(
          orderId,
          await preparePhoto(file),
          zone ? { zone } : {}
        );
        setPhotos((current) => [...current, photo]);
        saved += 1;
      } catch (error) {
        toast.error(getErrorMessage(error));
      } finally {
        setPendingTagged((count) => count - 1);
      }
    }
    if (saved > 0) {
      toast.success(saved === 1 ? 'Foto agregada.' : `${String(saved)} fotos agregadas.`);
    }
  };

  return {
    ...gallery,
    pendingUploads: gallery.pendingUploads + pendingTagged,
    uploadTagged,
  };
}
