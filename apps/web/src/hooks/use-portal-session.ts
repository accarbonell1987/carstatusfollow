'use client';

import { useContext } from 'react';

import { PortalSessionContext, type PortalSessionValue } from '@/providers/portal-session-provider';

/** The signed-in customer. Only valid under PortalSessionProvider (the portal account layout). */
export function usePortalSession(): PortalSessionValue {
  const value = useContext(PortalSessionContext);
  if (!value) {
    throw new Error('usePortalSession must be used inside PortalSessionProvider');
  }
  return value;
}
