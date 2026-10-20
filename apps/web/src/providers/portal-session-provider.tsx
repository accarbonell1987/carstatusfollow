'use client';

import { ServiceError } from '@core/core/errors';
import { createContext, useCallback, useEffect, useMemo, useState } from 'react';

import { useDomainServices } from '@/hooks/use-domain-services';
import { analytics } from '@/lib/analytics';
import { portalTokenStorage } from '@/lib/services';
import { getErrorMessage } from '@/shared';
import type { PortalOverview } from '@/types/entities';

export interface PortalSessionValue {
  overview: PortalOverview;
  signOut: () => Promise<void>;
  isSigningOut: boolean;
}

export const PortalSessionContext = createContext<PortalSessionValue | null>(null);

interface PortalSessionProviderProps {
  children: React.ReactNode;
  /**
   * Shown instead of the children when the overview cannot load. `needsLink`: there is no
   * usable session, so the customer has to open a new link.
   */
  renderError: (failure: { message: string; needsLink: boolean }) => React.ReactNode;
}

/**
 * Loads the signed-in customer before rendering the portal screens. Without a session the
 * API says why, and that message is what the customer sees. Renders nothing until it knows.
 */
export function PortalSessionProvider({ children, renderError }: PortalSessionProviderProps) {
  const { portal } = useDomainServices();
  const [overview, setOverview] = useState<PortalOverview | null>(null);
  const [failure, setFailure] = useState<{ message: string; needsLink: boolean } | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  // Bumped after signing out, so the API tells this device it has no session any more.
  const [loadCount, setLoadCount] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    const load = async () => {
      try {
        const loaded = await portal.getOverview();
        if (isCurrent) {
          setFailure(null);
          setOverview(loaded);
          analytics.startPortal();
        }
      } catch (error) {
        if (!isCurrent) {
          return;
        }
        const needsLink = error instanceof ServiceError && error.isUnauthorized;
        if (needsLink) {
          portalTokenStorage.clear();
        }
        setFailure({ message: getErrorMessage(error), needsLink });
      }
    };
    void load();
    return () => {
      isCurrent = false;
    };
  }, [portal, loadCount]);

  const signOut = useCallback(async (): Promise<void> => {
    setIsSigningOut(true);
    try {
      await portal.signOut();
    } catch {
      // The session is revoked on the server when possible; this device forgets it either way.
    } finally {
      portalTokenStorage.clear();
      setOverview(null);
      setIsSigningOut(false);
      setLoadCount((count) => count + 1);
    }
  }, [portal]);

  const value = useMemo(
    () => (overview ? { overview, signOut, isSigningOut } : null),
    [overview, signOut, isSigningOut]
  );

  if (failure) {
    return <>{renderError(failure)}</>;
  }

  if (!value) {
    return null;
  }

  return <PortalSessionContext.Provider value={value}>{children}</PortalSessionContext.Provider>;
}
