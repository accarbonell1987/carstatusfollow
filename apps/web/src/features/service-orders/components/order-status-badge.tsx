import { Badge } from '@core/ui';

import { statusLabels } from '../service-orders.constants';
import type { ServiceOrderStatus } from '../service-orders.types';

const variants: Record<ServiceOrderStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  received: 'outline',
  in_progress: 'default',
  waiting_parts: 'secondary',
  finished: 'default',
  delivered: 'secondary',
  cancelled: 'destructive',
};

export function OrderStatusBadge({ status }: { status: ServiceOrderStatus }) {
  return <Badge variant={variants[status]}>{statusLabels[status]}</Badge>;
}
