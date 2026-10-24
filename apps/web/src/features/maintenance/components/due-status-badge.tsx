import type { MaintenanceDueStatus } from '../maintenance.types';

import { dueStatusTones } from '@/shared';
import { NomenclatorText, StatusBadge } from '@/shared/components';

export function DueStatusBadge({ status }: { status: MaintenanceDueStatus }) {
  return (
    <StatusBadge tone={dueStatusTones[status]}>
      <NomenclatorText group="VEN" code={status} />
    </StatusBadge>
  );
}
