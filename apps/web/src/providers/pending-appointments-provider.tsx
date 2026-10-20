'use client';

import { usePathname } from 'next/navigation';
import { createContext, useCallback, useEffect, useMemo, useState } from 'react';

import { useDomainServices } from '@/hooks/use-domain-services';
import { usePlan } from '@/hooks/use-plan';

/** How often the count is refreshed while the screen stays open. */
const REFRESH_MS = 60_000;

export interface PendingAppointmentsValue {
  /** Requests waiting for an answer. */
  count: number;
  /** For screens that just answered one, so the navigation does not lag behind. */
  refresh: () => void;
}

export const PendingAppointmentsContext = createContext<PendingAppointmentsValue | null>(null);

/**
 * Keeps the count of appointment requests waiting for an answer, for the navigation badge.
 * Refreshed on every screen change, when the window regains focus and every minute. A failed
 * refresh keeps the last count: the badge is a hint, and the Turnos page shows real errors.
 * A plan without turnos has nothing to count, so it never asks.
 */
export function PendingAppointmentsProvider({ children }: { children: React.ReactNode }) {
  const { appointments } = useDomainServices();
  const { hasPortal } = usePlan();
  const pathname = usePathname();
  const [count, setCount] = useState(0);

  const refresh = useCallback(() => {
    if (!hasPortal) {
      return;
    }
    appointments
      .listByView({ view: 'pending', page: 1, pageSize: 1 })
      .then((result) => {
        setCount(result.total);
      })
      .catch(() => undefined);
  }, [appointments, hasPortal]);

  useEffect(() => {
    refresh();
  }, [refresh, pathname]);

  useEffect(() => {
    const timer = window.setInterval(refresh, REFRESH_MS);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);

  const value = useMemo(() => ({ count, refresh }), [count, refresh]);

  return (
    <PendingAppointmentsContext.Provider value={value}>
      {children}
    </PendingAppointmentsContext.Provider>
  );
}
