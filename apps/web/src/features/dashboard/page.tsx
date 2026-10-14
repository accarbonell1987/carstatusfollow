'use client';

import { Alert, AlertDescription, Spinner } from '@core/ui';

import { StaffSummaryCard } from './components';
import { useStaffSession } from './hooks';

export function DashboardPage() {
  const { profile, isLoading, errorMessage, signOut, isSigningOut } = useStaffSession();

  const handleSignOut = () => {
    void signOut();
  };

  return (
    <main className="bg-muted/30 flex min-h-screen items-center justify-center px-4">
      {isLoading ? <Spinner /> : null}
      {errorMessage ? (
        <Alert variant="destructive" className="max-w-md">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}
      {profile ? (
        <StaffSummaryCard profile={profile} onSignOut={handleSignOut} isSigningOut={isSigningOut} />
      ) : null}
    </main>
  );
}
