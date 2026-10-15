'use client';

import { useContext } from 'react';

import {
  PendingAppointmentsContext,
  type PendingAppointmentsValue,
} from '@/providers/pending-appointments-provider';

/** Requests waiting for an answer. Only valid under PendingAppointmentsProvider (the shop layout). */
export function usePendingAppointments(): PendingAppointmentsValue {
  const value = useContext(PendingAppointmentsContext);
  if (!value) {
    throw new Error('usePendingAppointments must be used inside PendingAppointmentsProvider');
  }
  return value;
}
