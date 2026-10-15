'use client';

import { useEffect, useState } from 'react';

import type { VehicleCodeSummary } from '../portal.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { portalTokenStorage } from '@/lib/services';
import { getErrorMessage } from '@/shared';

/** The QR sticker page: what the code points to, and asking for a link by email. */
export function useVehicleCode(code: string) {
  const { portal } = useDomainServices();
  const [summary, setSummary] = useState<VehicleCodeSummary | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isRequesting, setIsRequesting] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [isRequested, setIsRequested] = useState(false);
  // Read once: whether this device already has a portal session to go back to.
  const [hasSession] = useState(() => portalTokenStorage.get() !== null);

  useEffect(() => {
    let isCurrent = true;
    const load = async () => {
      try {
        const loaded = await portal.describeVehicleCode(code);
        if (isCurrent) {
          setSummary(loaded);
        }
      } catch (error) {
        if (isCurrent) {
          setLoadError(getErrorMessage(error));
        }
      }
    };
    void load();
    return () => {
      isCurrent = false;
    };
  }, [portal, code]);

  const requestLink = async (email: string) => {
    setIsRequesting(true);
    setRequestError(null);
    try {
      await portal.requestLink(code, email);
      setIsRequested(true);
    } catch (error) {
      setRequestError(getErrorMessage(error));
    } finally {
      setIsRequesting(false);
    }
  };

  return { summary, loadError, hasSession, requestLink, isRequesting, requestError, isRequested };
}
