'use client';

import { useContext } from 'react';

import { StaffSessionContext, type StaffSessionValue } from '@/providers/staff-session-provider';

/** The signed-in staff member. Only valid under StaffSessionProvider (the shop layout). */
export function useStaffSession(): StaffSessionValue {
  const value = useContext(StaffSessionContext);
  if (!value) {
    throw new Error('useStaffSession must be used inside StaffSessionProvider');
  }
  return value;
}
