import { Badge } from '@core/ui';

import { dueStatusLabels } from '../maintenance.constants';
import type { MaintenanceDueStatus } from '../maintenance.types';

const variants: Record<MaintenanceDueStatus, 'destructive' | 'default' | 'secondary'> = {
  overdue: 'destructive',
  due: 'default',
  upcoming: 'secondary',
};

export function DueStatusBadge({ status }: { status: MaintenanceDueStatus }) {
  return <Badge variant={variants[status]}>{dueStatusLabels[status]}</Badge>;
}
