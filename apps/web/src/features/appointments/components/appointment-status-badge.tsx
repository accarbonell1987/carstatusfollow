import { appointmentStatusLabels } from '../appointments.constants';
import type { AppointmentStatus } from '../appointments.types';

import { appointmentStatusTones } from '@/shared';
import { StatusBadge } from '@/shared/components';

export function AppointmentStatusBadge({ status }: { status: AppointmentStatus }) {
  return (
    <StatusBadge tone={appointmentStatusTones[status]}>
      {appointmentStatusLabels[status]}
    </StatusBadge>
  );
}
