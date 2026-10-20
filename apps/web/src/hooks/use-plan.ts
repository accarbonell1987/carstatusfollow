'use client';

import { useStaffSession } from './use-staff-session';

/** What the organization's plan includes; mirrors the API's requireModule checks. */
export function usePlan() {
  const { profile } = useStaffSession();

  return {
    /** Portal links, QR stickers, status emails and turnos. */
    hasPortal: profile.modules.includes('portal'),
    hasMaintenance: profile.modules.includes('maintenance'),
    hasRepairs: profile.modules.includes('repairs'),
  };
}
