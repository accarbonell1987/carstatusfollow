'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useDomainServices } from '@/hooks/use-domain-services';
import { portalTokenStorage } from '@/lib/services';
import { getErrorMessage, routes } from '@/shared';

/**
 * Exchanges the token in a portal link for a session on this device, then goes to the
 * customer's vehicles. Links can be opened more than once, so a repeated call is harmless.
 */
export function useOpenPortalSession(linkToken: string, source: string | undefined) {
  const router = useRouter();
  const { portal } = useDomainServices();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    const open = async () => {
      try {
        const { accessToken } = await portal.openSession(linkToken, source);
        portalTokenStorage.set(accessToken);
        router.replace(routes.portal);
      } catch (error) {
        if (isCurrent) {
          setErrorMessage(getErrorMessage(error));
        }
      }
    };
    void open();
    return () => {
      isCurrent = false;
    };
  }, [portal, linkToken, source, router]);

  return { errorMessage };
}
