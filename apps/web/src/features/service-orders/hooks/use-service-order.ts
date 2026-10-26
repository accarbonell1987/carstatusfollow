'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import type { ServiceOrder, ServiceOrderStatus } from '../service-orders.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';
import type {
  ServiceOrderItemCreate,
  ServiceOrderItemUpdate,
  ServiceOrderUpdate,
} from '@/types/entities';

/** One order and every change to it. Each call returns the whole order, totals included. */
export function useServiceOrder(id: string) {
  const { serviceOrders } = useDomainServices();
  const [order, setOrder] = useState<ServiceOrder | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setOrder(await serviceOrders.getDetail(id));
    } catch (error) {
      setLoadError(getErrorMessage(error));
    }
  }, [serviceOrders, id]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Returns whether the change went through, so dialogs know when to close. */
  const run = async (change: () => Promise<ServiceOrder>, successMessage: string) => {
    setIsSaving(true);
    try {
      setOrder(await change());
      toast.success(successMessage);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  return {
    order,
    loadError,
    isSaving,
    changeStatus: (status: ServiceOrderStatus) =>
      run(() => serviceOrders.changeStatus(id, status), 'Estado actualizado.'),
    saveDetails: (changes: ServiceOrderUpdate) =>
      run(() => serviceOrders.updateDetails(id, changes), 'Orden guardada.'),
    /**
     * Saves notes without the toast or the busy state: the autosave line says how it went, and
     * a busy state would disable the page every time someone stops typing.
     */
    autosaveDetails: async (changes: ServiceOrderUpdate) => {
      try {
        setOrder(await serviceOrders.updateDetails(id, changes));
        return true;
      } catch {
        return false;
      }
    },
    addItem: (item: ServiceOrderItemCreate) =>
      run(() => serviceOrders.addItem(id, item), 'Ítem agregado.'),
    /**
     * Adds an item without the toast or the busy state: whoever adds several at once says how
     * the whole batch went, and one line per item would bury it.
     */
    addItemQuietly: async (item: ServiceOrderItemCreate) => {
      try {
        setOrder(await serviceOrders.addItem(id, item));
        return true;
      } catch {
        return false;
      }
    },
    updateItem: (itemId: string, changes: ServiceOrderItemUpdate) =>
      run(() => serviceOrders.updateItem(id, itemId, changes), 'Ítem actualizado.'),
    removeItem: (itemId: string) =>
      run(() => serviceOrders.removeItem(id, itemId), 'Ítem quitado.'),
  };
}
