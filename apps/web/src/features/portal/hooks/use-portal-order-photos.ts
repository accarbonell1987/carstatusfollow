'use client';

import { useCallback, useState } from 'react';

import type { Photo } from '../portal.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';

export interface OrderPhotosState {
  photos: Photo[] | null;
  isLoading: boolean;
  loadError: string | null;
}

const notLoaded: OrderPhotosState = { photos: null, isLoading: false, loadError: null };

/** Photos of a vehicle's orders: the visit in progress loads its own, the rest on request. */
export function usePortalOrderPhotos() {
  const { portal } = useDomainServices();
  const [byOrder, setByOrder] = useState<Record<string, OrderPhotosState>>({});

  // Stable, so the page can load the current visit's photos from an effect.
  const load = useCallback(
    async (orderId: string) => {
      const update = (state: OrderPhotosState) => {
        setByOrder((current) => ({ ...current, [orderId]: state }));
      };
      update({ photos: null, isLoading: true, loadError: null });
      try {
        update({ ...notLoaded, photos: await portal.listOrderPhotos(orderId) });
      } catch (error) {
        update({ ...notLoaded, loadError: getErrorMessage(error) });
      }
    },
    [portal]
  );

  const photosOf = (orderId: string): OrderPhotosState => byOrder[orderId] ?? notLoaded;

  return { photosOf, load };
}
