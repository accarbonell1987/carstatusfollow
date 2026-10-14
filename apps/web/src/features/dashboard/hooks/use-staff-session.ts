'use client';

import { ServiceError } from '@core/core/errors';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useDomainServices } from '@/hooks/use-domain-services';
import { coreServices } from '@/lib/services';
import { getErrorMessage, routes } from '@/shared';
import type { StaffProfile } from '@/types/entities';

interface UseStaffSessionReturn {
  profile: StaffProfile | null;
  isLoading: boolean;
  errorMessage: string | null;
  signOut: () => Promise<void>;
  isSigningOut: boolean;
}

/**
 * Loads who is signed in. Without a valid session it sends the person to the sign-in screen.
 */
export function useStaffSession(): UseStaffSessionReturn {
  const router = useRouter();
  const { session } = useDomainServices();
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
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
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    void loadProfile();

    return () => {
      isCurrent = false;
    };
  }, [router, session]);

  const signOut = async (): Promise<void> => {
    setIsSigningOut(true);

    try {
      await session.signOut();
    } catch {
      // The session is revoked on the server when possible; this device forgets it either way.
    } finally {
      coreServices.tokenProvider.clear();
      router.replace(routes.signIn);
    }
  };

  return { profile, isLoading, errorMessage, signOut, isSigningOut };
}
