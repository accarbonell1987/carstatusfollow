'use client';

import { CircleAlertIcon } from 'lucide-react';
import { useParams, useSearchParams } from 'next/navigation';

import { PortalHeader, PortalMessage } from './components';
import { useOpenPortalSession } from './hooks';

/** Where portal links lead: signs this device in and moves on to the customer's vehicles. */
export function PortalLinkPage() {
  const { token } = useParams<{ token: string }>();
  const source = useSearchParams().get('src') ?? undefined;
  const { errorMessage } = useOpenPortalSession(token, source);

  if (!errorMessage) {
    return null;
  }

  return (
    <>
      <PortalHeader title="CarStatus" />
      <main className="px-4">
        <PortalMessage
          icon={CircleAlertIcon}
          title="No pudimos abrir el link"
          description={errorMessage}
        />
      </main>
    </>
  );
}
