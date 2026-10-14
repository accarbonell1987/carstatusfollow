'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { SignInCredentials } from '../auth.types';

import { coreServices, sessionAuthStrategy } from '@/lib/services';
import { getErrorMessage, routes } from '@/shared';

interface UseSignInReturn {
  signIn: (credentials: SignInCredentials) => Promise<void>;
  isSigningIn: boolean;
  errorMessage: string | null;
}

/**
 * Exchanges the typed credentials for a session, stores its tokens and opens the home screen.
 * Sign-in is the one call that cannot go through a domain service: there is no token yet.
 */
export function useSignIn(): UseSignInReturn {
  const router = useRouter();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const signIn = async (credentials: SignInCredentials): Promise<void> => {
    setIsSigningIn(true);
    setErrorMessage(null);

    try {
      const tokens = await sessionAuthStrategy.login(credentials);
      sessionAuthStrategy.stageTokens(tokens);
      coreServices.tokenProvider.clear();
      await coreServices.tokenProvider.getAccessToken();
      router.replace(routes.home);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setIsSigningIn(false);
    }
  };

  return { signIn, isSigningIn, errorMessage };
}
