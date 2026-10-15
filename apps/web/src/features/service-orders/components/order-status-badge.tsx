import { statusLabels } from '../service-orders.constants';
import type { ServiceOrderStatus } from '../service-orders.types';

import { orderStatusTones } from '@/shared';
import { StatusBadge } from '@/shared/components';

export function OrderStatusBadge({ status }: { status: ServiceOrderStatus }) {
  return <StatusBadge tone={orderStatusTones[status]}>{statusLabels[status]}</StatusBadge>;
}
