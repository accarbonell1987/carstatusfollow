'use client';

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDomainServices } from './use-domain-services';

import type { PlanAllowance } from '@/types/entities';

/**
 * The month's orders against the plan's cap, for the warning in the shop's frame. Refreshed
 * on every screen change, so opening an order shows on the next screen, and when the window
 * regains focus. A failed refresh keeps the last answer: the API is what enforces the cap.
 */
export function usePlanUsage(): PlanAllowance | null {
  const { plan } = useDomainServices();
  const pathname = usePathname();
  const [orders, setOrders] = useState<PlanAllowance | null>(null);

  const refresh = useCallback(() => {
    plan
      .usage()
      .then((usage) => {
        setOrders(usage.orders);
      })
      .catch(() => undefined);
  }, [plan]);

  useEffect(() => {
    refresh();
  }, [refresh, pathname]);

  useEffect(() => {
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);

  return orders;
}
