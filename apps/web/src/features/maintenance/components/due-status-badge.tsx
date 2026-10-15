import { dueStatusLabels } from '../maintenance.constants';
import type { MaintenanceDueStatus } from '../maintenance.types';

import { dueStatusTones } from '@/shared';
import { StatusBadge } from '@/shared/components';

export function DueStatusBadge({ status }: { status: MaintenanceDueStatus }) {
  return <StatusBadge tone={dueStatusTones[status]}>{dueStatusLabels[status]}</StatusBadge>;
}
