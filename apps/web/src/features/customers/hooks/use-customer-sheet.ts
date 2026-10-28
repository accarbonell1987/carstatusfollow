'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { SHEET_RECENT_ORDERS, SHEET_VEHICLES } from '../customers.constants';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';
import type { ServiceOrderSummary, Vehicle } from '@/types/entities';

interface CustomerSheetData {
  vehicles: Vehicle[];
  recentOrders: ServiceOrderSummary[];
  /** Every order of theirs that was not cancelled is a visit; null while unknown. */
  orderCount: number | null;
  isLoading: boolean;
}

const EMPTY_SHEET: CustomerSheetData = {
  vehicles: [],
  recentOrders: [],
  orderCount: null,
  isLoading: false,
};

/**
 * What the side panel adds to a list row: the customer's vehicles and last orders, and
 * saving the shop's notes about them. Each part fails on its own.
 */
export function useCustomerSheet(customerId: string | null, onNotesSaved: () => void) {
  const { customers, vehicles, serviceOrders } = useDomainServices();
  const [data, setData] = useState<CustomerSheetData>(EMPTY_SHEET);
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  // Bumped to load the panel again, e.g. after a vehicle was added from it.
  const [loadCount, setLoadCount] = useState(0);

  useEffect(() => {
    if (customerId === null) {
      setData(EMPTY_SHEET);
      return;
    }
    let isCurrent = true;
    setData({ ...EMPTY_SHEET, isLoading: true });
    const load = async () => {
      const [owned, orders] = await Promise.all([
        vehicles
          .filter({ page: 1, pageSize: SHEET_VEHICLES, customerId })
          .then((page) => page.data)
          .catch(() => []),
        serviceOrders
          .filter({ page: 1, pageSize: SHEET_RECENT_ORDERS, customerId })
          .catch(() => null),
      ]);
      if (isCurrent) {
        setData({
          vehicles: owned,
          recentOrders: orders?.data ?? [],
          orderCount: orders?.total ?? null,
          isLoading: false,
        });
      }
    };
    void load();
    return () => {
      isCurrent = false;
    };
  }, [vehicles, serviceOrders, customerId, loadCount]);

  const reload = () => {
    setLoadCount((count) => count + 1);
  };

  const saveNotes = async (notes: string) => {
    if (customerId === null) {
      return;
    }
    setIsSavingNotes(true);
    try {
      await customers.update(customerId, { notes: notes.trim() || null });
      toast.success('Nota guardada.');
      onNotesSaved();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSavingNotes(false);
    }
  };

  return { ...data, isSavingNotes, saveNotes, reload };
}
