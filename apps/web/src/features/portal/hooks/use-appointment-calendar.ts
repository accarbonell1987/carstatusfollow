'use client';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useFileDownload } from '@/hooks/use-file-download';

/** Downloads a confirmed appointment for the customer to keep in their phone's calendar. */
export function useAppointmentCalendar() {
  const { portal } = useDomainServices();
  return useFileDownload<{ id: string }>(
    (appointment) => portal.downloadAppointmentCalendar(appointment.id),
    () => 'turno.ics'
  );
}
