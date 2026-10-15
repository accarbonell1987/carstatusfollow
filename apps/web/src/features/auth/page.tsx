'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@core/ui';
import { WrenchIcon } from 'lucide-react';

import type { SignInCredentials } from './auth.types';
import { SignInForm } from './components';
import { useSignIn } from './hooks';

import { SiteFooter } from '@/shared/components';

export function SignInPage() {
  const { signIn, isSigningIn, errorMessage } = useSignIn();

  const handleSubmit = (credentials: SignInCredentials) => {
    void signIn(credentials);
  };

  return (
    <div className="bg-muted/30 flex min-h-screen flex-col">
      <main className="flex flex-1 items-center justify-center px-4 py-8">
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
