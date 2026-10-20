'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import { useDomainServices } from '@/hooks/use-domain-services';
import { usePhotoGallery } from '@/hooks/use-photo-gallery';
import { getErrorMessage } from '@/shared';
import type { Photo } from '@/types/entities';

/** A vehicle's own photos and its cover. The API refuses to remove the last one. */
export function useVehiclePhotos(vehicleId: string) {
  const { vehicles } = useDomainServices();
  const gallery = usePhotoGallery(vehicles, vehicleId, true);
  const { setPhotos } = gallery;
  const [isSettingCover, setIsSettingCover] = useState(false);

  /** Returns whether it went through, so the viewer knows to close. */
  const setCover = async (photo: Photo) => {
    setIsSettingCover(true);
    try {
      await vehicles.setCover(vehicleId, photo.id);
      setPhotos((current) =>
        current.map((stored) => ({ ...stored, isCover: stored.id === photo.id }))
      );
      toast.success('Portada cambiada.');
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error));
      return false;
    } finally {
      setIsSettingCover(false);
    }
  };

  return { ...gallery, isSettingCover, setCover };
}
