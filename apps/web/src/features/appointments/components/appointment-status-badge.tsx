import { Badge } from '@core/ui';

import { appointmentStatusLabels } from '../appointments.constants';
import type { AppointmentStatus } from '../appointments.types';

const variants: Record<AppointmentStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  requested: 'secondary',
  confirmed: 'default',
  declined: 'destructive',
  cancelled: 'outline',
};

export function AppointmentStatusBadge({ status }: { status: AppointmentStatus }) {
  return <Badge variant={variants[status]}>{appointmentStatusLabels[status]}</Badge>;
}
