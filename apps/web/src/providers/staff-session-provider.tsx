'use client';

import { ServiceError } from '@core/core/errors';
import { createContext, useCallback, useEffect, useMemo, useState } from 'react';

import { useDomainServices } from '@/hooks/use-domain-services';
import { analytics } from '@/lib/analytics';
import { HUB_ORIGIN, hubSession } from '@/lib/api';
import { subscribeToUnauthorized } from '@/lib/services';
import { getErrorMessage } from '@/shared';
import type { StaffProfile } from '@/types/entities';

export interface StaffSessionValue {
  profile: StaffProfile;
  /** After the owner renames the shop or changes its logo, so the header shows it at once. */
  updateShop: (shop: Pick<StaffProfile['shop'], 'name' | 'currency' | 'logoUrl'>) => void;
}

export const StaffSessionContext = createContext<StaffSessionValue | null>(null);

/** Why there is no session: never got one (opened outside the hub) or it ended while working. */
type MissingSession = 'outside-hub' | 'expired';

const MISSING_SESSION_TEXT: Record<MissingSession, { message: string; action: string }> = {
  'outside-hub': {
    message: 'CarStatus se abre desde Corehub, con tu cuenta de la organización.',
    action: 'Ir a Corehub',
  },
  expired: {
    message: 'Tu sesión venció. Volvé a iniciar sesión para seguir trabajando.',
    action: 'Iniciar sesión',
  },
};

/**
 * Loads who is signed in before rendering the shop screens. Sign-in lives in the
 * core-platform hub, which frames this app and hands over the token: without one (opened
 * outside the hub, or the session ended there) the screen points the person to the hub.
 * Once in, a sign-out from the hub or a request the API rejects for lack of session
 * replaces the screen the same way, instead of leaving it half loaded.
 * Renders nothing until it knows.
 */
export function StaffSessionProvider({ children }: { children: React.ReactNode }) {
  const { session } = useDomainServices();
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [missingSession, setMissingSession] = useState<MissingSession | null>(null);
  const isSignedIn = profile !== null;

  useEffect(() => hubSession.start(), []);

  useEffect(() => {
    if (!isSignedIn) {
      return undefined;
    }
    const expire = () => {
      setMissingSession('expired');
    };
    const stopHub = hubSession.subscribeToSignOut(expire);
    const stopApi = subscribeToUnauthorized(expire);
    return () => {
      stopHub();
      stopApi();
    };
  }, [isSignedIn]);

  useEffect(() => {
    let isCurrent = true;

    const loadProfile = async () => {
      try {
        const loadedProfile = await session.getProfile();
        if (isCurrent) {
          setProfile(loadedProfile);
          analytics.identifyStaff({
            userId: loadedProfile.user.id,
            shopId: loadedProfile.shop.id,
            role: loadedProfile.role,
            modules: loadedProfile.modules,
          });
        }
      } catch (error) {
        if (!isCurrent) {
          return;
        }
        if (error instanceof ServiceError && error.isUnauthorized) {
          setMissingSession('outside-hub');
          return;
        }
        setErrorMessage(getErrorMessage(error));
      }
    };

    void loadProfile();

    return () => {
      isCurrent = false;
    };
  }, [session]);

  const updateShop = useCallback(
    ({ name, currency, logoUrl }: Pick<StaffProfile['shop'], 'name' | 'currency' | 'logoUrl'>) => {
      setProfile((current) =>
        current ? { ...current, shop: { ...current.shop, name, currency, logoUrl } } : current
      );
    },
    []
  );

  const value = useMemo(() => (profile ? { profile, updateShop } : null), [profile, updateShop]);

  if (missingSession) {
    const { message, action } = MISSING_SESSION_TEXT[missingSession];
    // `_top`: inside the hub this replaces the hub page, which opens its login when needed.
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-8 text-center">
        <p className="text-sm">{message}</p>
        <a href={HUB_ORIGIN} target="_top" className="text-primary text-sm font-medium underline">
          {action}
        </a>
      </div>
    );
  }

  if (errorMessage) {
    return <p className="text-destructive p-8 text-center text-sm">{errorMessage}</p>;
  }

  if (!value) {
    return null;
  }

  return <StaffSessionContext.Provider value={value}>{children}</StaffSessionContext.Provider>;
}
