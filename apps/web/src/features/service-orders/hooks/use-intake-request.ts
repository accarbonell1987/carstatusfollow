'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { routes } from '@/shared';

/**
 * "Nueva recepción" in the header lands on the orders list with `?intake=1`: open the AI
 * reception once and clear the flag, so a reload or the back button does not open it again.
 */
export function useIntakeRequest(openIntake: () => void) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isRequested = searchParams.get('intake') === '1';
  const openRef = useRef(openIntake);
  openRef.current = openIntake;

  useEffect(() => {
    if (!isRequested) {
      return;
    }
    openRef.current();
    router.replace(routes.serviceOrders);
  }, [isRequested, router]);
}
