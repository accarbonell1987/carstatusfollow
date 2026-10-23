'use client';

import { useEffect, useState } from 'react';

import { useDomainServices } from '@/hooks/use-domain-services';
import type { ServiceOrderStatusChange } from '@/types/entities';

/**
 * The status changes of an order, for the stepper and the activity list. It reloads whenever
 * the order changes version (`refreshKey`), since every status change returns a new one. A
 * failure is left quiet: the stepper falls back to the order's own dates.
 */
export function useOrderStatusHistory(orderId: string, refreshKey: string | undefined) {
  const { serviceOrders } = useDomainServices();
  const [history, setHistory] = useState<ServiceOrderStatusChange[]>([]);

  useEffect(() => {
    let isCurrent = true;
    serviceOrders
      .getStatusHistory(orderId)
      .then((changes) => {
        if (isCurrent) {
          setHistory(changes);
        }
      })
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [serviceOrders, orderId, refreshKey]);

  return history;
}
