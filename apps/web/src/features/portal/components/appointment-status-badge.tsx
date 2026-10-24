import type { AppointmentStatus } from '../portal.types';

import { appointmentStatusTones } from '@/shared';
import { NomenclatorText, StatusBadge } from '@/shared/components';

export function AppointmentStatusBadge({ status }: { status: AppointmentStatus }) {
  return (
    <StatusBadge tone={appointmentStatusTones[status]}>
      <NomenclatorText group="TUR" code={status} />
    </StatusBadge>
  );
}
