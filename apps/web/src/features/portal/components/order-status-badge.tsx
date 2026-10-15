import { orderStatusLabels } from '../portal.constants';
import type { ServiceOrderStatus } from '../portal.types';

import { orderStatusTones } from '@/shared';
import { StatusBadge } from '@/shared/components';

export function OrderStatusBadge({ status }: { status: ServiceOrderStatus }) {
  return <StatusBadge tone={orderStatusTones[status]}>{orderStatusLabels[status]}</StatusBadge>;
}
