'use client';

import { ServiceError } from '@core/core/errors';
import { useRouter } from 'next/navigation';
import { createContext, useCallback, useEffect, useMemo, useState } from 'react';

import { useDomainServices } from '@/hooks/use-domain-services';
import { coreServices } from '@/lib/services';
import { getErrorMessage, routes } from '@/shared';
import type { StaffProfile } from '@/types/entities';

export interface StaffSessionValue {
  profile: StaffProfile;
  signOut: () => Promise<void>;
  isSigningOut: boolean;
  /** After the person edits their own name or email, so the header shows it at once. */
  updateUser: (user: StaffProfile['user']) => void;
  /** After the owner renames the shop or changes its logo, so the header shows it at once. */
  updateShop: (shop: Pick<StaffProfile['shop'], 'name' | 'currency' | 'logoUrl'>) => void;
}

export const StaffSessionContext = createContext<StaffSessionValue | null>(null);

/**
 * Loads who is signed in before rendering the shop screens, and sends the person to the
 * sign-in screen when there is no valid session. Renders nothing until it knows.
 */
export function StaffSessionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { session } = useDomainServices();
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    let isCurrent = true;

    const loadProfile = async () => {
      try {
        const loadedProfile = await session.getProfile();
        if (isCurrent) {
          setProfile(loadedProfile);
        }
      } catch (error) {
        if (!isCurrent) {
          return;
        }
        if (error instanceof ServiceError && error.isUnauthorized) {
          coreServices.tokenProvider.clear();
          router.replace(routes.signIn);
          return;
        }
        setErrorMessage(getErrorMessage(error));
      }
    };

    void loadProfile();

    return () => {
      isCurrent = false;
    };
  }, [router, session]);

  const signOut = useCallback(async (): Promise<void> => {
    setIsSigningOut(true);

    try {
      await session.signOut();
    } catch {
      // The session is revoked on the server when possible; this device forgets it either way.
    } finally {
      coreServices.tokenProvider.clear();
      router.replace(routes.signIn);
    }
  }, [router, session]);

  const updateUser = useCallback((user: StaffProfile['user']) => {
    setProfile((current) => (current ? { ...current, user } : current));
  }, []);

  const updateShop = useCallback(
    ({ name, currency, logoUrl }: Pick<StaffProfile['shop'], 'name' | 'currency' | 'logoUrl'>) => {
      setProfile((current) =>
        current ? { ...current, shop: { ...current.shop, name, currency, logoUrl } } : current
      );
    },
    []
  );

  const value = useMemo(
    () => (profile ? { profile, signOut, isSigningOut, updateUser, updateShop } : null),
    [profile, signOut, isSigningOut, updateUser, updateShop]
  );

  if (errorMessage) {
    return <p className="text-destructive p-8 text-center text-sm">{errorMessage}</p>;
  }

  if (!value) {
    return null;
  }

  return <StaffSessionContext.Provider value={value}>{children}</StaffSessionContext.Provider>;
}
