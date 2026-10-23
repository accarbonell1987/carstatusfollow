'use client';

import { useEffect, useState } from 'react';

import { SHEET_RECENT_ORDERS } from '../vehicles.constants';

import { useDomainServices } from '@/hooks/use-domain-services';
import { usePlan } from '@/hooks/use-plan';
import type { MaintenanceDue, Photo, ServiceOrderSummary } from '@/types/entities';

interface VehicleSheetData {
  photos: Photo[];
  recentOrders: ServiceOrderSummary[];
  /** The most urgent reminder; null without one or without maintenance in the plan. */
  nextService: MaintenanceDue | null;
  isLoading: boolean;
}

const EMPTY_SHEET: VehicleSheetData = {
  photos: [],
  recentOrders: [],
  nextService: null,
  isLoading: false,
};

/**
 * What the side panel adds to a list row: the photos, the last orders and the next service.
 * Each part fails on its own, so a missing piece leaves the rest of the card standing.
 */
export function useVehicleSheet(vehicleId: string | null): VehicleSheetData {
  const { vehicles, serviceOrders, maintenance } = useDomainServices();
  const { hasMaintenance } = usePlan();
  const [data, setData] = useState<VehicleSheetData>(EMPTY_SHEET);

  useEffect(() => {
    if (vehicleId === null) {
      setData(EMPTY_SHEET);
      return;
    }
    let isCurrent = true;
    setData({ ...EMPTY_SHEET, isLoading: true });
    const load = async () => {
      const [photos, orders, dues] = await Promise.all([
        vehicles.listPhotos(vehicleId).catch(() => []),
        serviceOrders
          .filter({ page: 1, pageSize: SHEET_RECENT_ORDERS, vehicleId })
          .then((page) => page.data)
          .catch(() => []),
        hasMaintenance
          ? maintenance
              .listDue({ view: 'all', vehicleId, page: 1, pageSize: 1 })
              .then((page) => page.data)
              .catch(() => [])
          : Promise.resolve([]),
      ]);
      if (isCurrent) {
        setData({
          photos,
          recentOrders: orders,
          nextService: dues[0] ?? null,
          isLoading: false,
        });
      }
    };
    void load();
    return () => {
      isCurrent = false;
    };
  }, [vehicles, serviceOrders, maintenance, hasMaintenance, vehicleId]);

  return data;
}
