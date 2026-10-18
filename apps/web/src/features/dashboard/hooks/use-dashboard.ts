'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared/error-messages';
import type { DashboardSummary } from '@/types/dashboard';

/** A request sequence invalidates older responses, including those from Strict Mode cleanup. */
export function useDashboard() {
  const { dashboard } = useDomainServices();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const inFlight = useRef(false);
  const sequence = useRef(0);

  const refresh = useCallback(
    async (isInitial = false) => {
      if (inFlight.current && !isInitial) {
        return;
      }
      const request = ++sequence.current;
      inFlight.current = true;
      setIsLoading(true);
      setError(null);
      try {
        const result = await dashboard.getSummary();
        if (sequence.current === request) {
          setSummary(result);
        }
      } catch (cause: unknown) {
        if (sequence.current === request) {
          setError(getErrorMessage(cause));
        }
      } finally {
        if (sequence.current === request) {
          inFlight.current = false;
          setIsLoading(false);
        }
      }
    },
    [dashboard]
  );

  useEffect(() => {
    void refresh(true);
    return () => {
      sequence.current += 1;
      inFlight.current = false;
    };
  }, [refresh]);

  return { summary, error, isLoading, refresh };
}
