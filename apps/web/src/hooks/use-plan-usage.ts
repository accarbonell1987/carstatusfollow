'use client';

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDomainServices } from './use-domain-services';

import type { PlanUsage } from '@/types/entities';

/**
 * The month's orders and AI credits against the plan's caps, for the warning in the shop's
 * frame. Refreshed on every screen change, so opening an order or using the assistant shows on
 * the next screen, and when the window regains focus. A failed refresh keeps the last answer:
 * the API is what enforces the caps.
 */
export function usePlanUsage(): PlanUsage | null {
  const { plan } = useDomainServices();
  const pathname = usePathname();
  const [usage, setUsage] = useState<PlanUsage | null>(null);

  const refresh = useCallback(() => {
    plan
      .usage()
      .then(setUsage)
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

  return usage;
}
