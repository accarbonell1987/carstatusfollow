'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@core/ui';
import { WrenchIcon } from 'lucide-react';
import dynamic from 'next/dynamic';

import type { SignInCredentials } from './auth.types';
import { SignInForm } from './components';
import { useSignIn } from './hooks';

import { illustrations, useMediaQuery } from '@/shared';
import { SiteFooter } from '@/shared/components';

// Only a wide screen shows the drawing, so a phone never downloads the player.
const LottieScene = dynamic(
  () => import('@/shared/components/lottie-scene').then((module) => module.LottieScene),
  { ssr: false }
);

export function SignInPage() {
  const { signIn, isSigningIn, errorMessage } = useSignIn();
  const isWide = useMediaQuery('(min-width: 1024px)');

  const handleSubmit = (credentials: SignInCredentials) => {
    void signIn(credentials);
  };

  return (
    <div className="bg-muted/30 flex min-h-screen flex-col">
      <main className="flex flex-1 items-center justify-center gap-16 px-4 py-8">
        {isWide ? (
          <LottieScene src={illustrations.workshop} isLooping className="h-72 w-96" />
        ) : null}
        <Card className="w-full max-w-sm">
          <CardHeader>
            <div className="bg-primary/10 mb-2 w-fit rounded-full p-3">
              <WrenchIcon className="text-primary h-6 w-6" />
            </div>
            <CardTitle>CarStatus</CardTitle>
            <CardDescription>Ingresá con tu cuenta del taller.</CardDescription>
          </CardHeader>
          <CardContent>
            <SignInForm
              onSubmit={handleSubmit}
              isSubmitting={isSigningIn}
              errorMessage={errorMessage}
            />
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
