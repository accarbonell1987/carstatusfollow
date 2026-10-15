'use client';

import { useState } from 'react';

import type { ServiceOrderPhoto } from '../portal.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';

export interface OrderPhotosState {
  photos: ServiceOrderPhoto[] | null;
  isLoading: boolean;
  loadError: string | null;
}

const notLoaded: OrderPhotosState = { photos: null, isLoading: false, loadError: null };

/** Photos of a vehicle's orders, each loaded only when the customer asks to see it. */
export function usePortalOrderPhotos() {
  const { portal } = useDomainServices();
  const [byOrder, setByOrder] = useState<Record<string, OrderPhotosState>>({});

  const update = (orderId: string, state: OrderPhotosState) => {
    setByOrder((current) => ({ ...current, [orderId]: state }));
  };

  const load = async (orderId: string) => {
    update(orderId, { photos: null, isLoading: true, loadError: null });
    try {
      update(orderId, { ...notLoaded, photos: await portal.listOrderPhotos(orderId) });
    } catch (error) {
      update(orderId, { ...notLoaded, loadError: getErrorMessage(error) });
    }
  };

  const photosOf = (orderId: string): OrderPhotosState => byOrder[orderId] ?? notLoaded;

  return { photosOf, load };
}
