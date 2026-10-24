import type { ServiceOrderStatus } from '../service-orders.types';

import { orderStatusTones } from '@/shared';
import { NomenclatorText, StatusBadge } from '@/shared/components';

export function OrderStatusBadge({ status }: { status: ServiceOrderStatus }) {
  return (
    <StatusBadge tone={orderStatusTones[status]}>
      <NomenclatorText group="ORD" code={status} />
    </StatusBadge>
  );
}
