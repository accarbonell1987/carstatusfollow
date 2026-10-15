'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage, shrinkPhoto } from '@/shared';
import type { ServiceOrderPhoto } from '@/types/entities';

/** An order's photos: loading, uploading several at once, and removing one. */
export function useOrderPhotos(orderId: string) {
  const { serviceOrders } = useDomainServices();
  const [photos, setPhotos] = useState<ServiceOrderPhoto[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pendingUploads, setPendingUploads] = useState(0);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setPhotos(await serviceOrders.listPhotos(orderId));
    } catch (error) {
      setLoadError(getErrorMessage(error));
    }
  }, [serviceOrders, orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  /** One request per photo, so a bad file does not stop the rest. */
  const upload = async (files: File[]) => {
    setPendingUploads((count) => count + files.length);
    let failures = 0;
    for (const file of files) {
      try {
        const photo = await serviceOrders.uploadPhoto(orderId, await shrinkPhoto(file));
        setPhotos((current) => [...current, photo]);
      } catch (error) {
        failures += 1;
        toast.error(getErrorMessage(error));
      } finally {
        setPendingUploads((count) => count - 1);
      }
    }
    const saved = files.length - failures;
    if (saved > 0) {
      toast.success(saved === 1 ? 'Foto agregada.' : `${String(saved)} fotos agregadas.`);
    }
  };

  /** Returns whether it went through, so the viewer knows to close. */
  const remove = async (photo: ServiceOrderPhoto) => {
    setRemovingId(photo.id);
    try {
      await serviceOrders.removePhoto(orderId, photo.id);
      setPhotos((current) => current.filter((stored) => stored.id !== photo.id));
      toast.success('Foto borrada.');
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error));
      return false;
    } finally {
      setRemovingId(null);
    }
  };

  return { photos, loadError, pendingUploads, removingId, upload, remove, reload: load };
}
