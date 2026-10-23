'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import type { PhotoMethods } from '@/services';
import { getErrorMessage, preparePhoto } from '@/shared';
import type { Photo, PhotoSlot } from '@/types/entities';

/**
 * The photos of one order or one vehicle: loading, uploading several at once and removing
 * one. Takes the domain service itself, since both share the same photo calls. Vehicle
 * photos also send a thumbnail, which lists show.
 */
export function usePhotoGallery(service: PhotoMethods, ownerId: string, hasThumbnails = false) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [pendingUploads, setPendingUploads] = useState(0);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setPhotos(await service.listPhotos(ownerId));
      setIsLoaded(true);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    }
  }, [service, ownerId]);

  useEffect(() => {
    void load();
  }, [load]);

  /** One request per photo, so a bad file does not stop the rest. `slot` tags order photos. */
  const upload = async (files: File[], slot?: PhotoSlot) => {
    setPendingUploads((count) => count + files.length);
    let failures = 0;
    for (const file of files) {
      try {
        const photo = await service.uploadPhoto(ownerId, await preparePhoto(file, hasThumbnails), {
          slot,
        });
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
  const remove = async (photo: Photo) => {
    setRemovingId(photo.id);
    try {
      await service.removePhoto(ownerId, photo.id);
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

  return {
    photos,
    setPhotos,
    isLoaded,
    loadError,
    pendingUploads,
    removingId,
    upload,
    remove,
    reload: load,
  };
}
