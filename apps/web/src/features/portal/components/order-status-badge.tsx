import { Badge } from '@core/ui';

import { orderStatusLabels } from '../portal.constants';
import type { ServiceOrderStatus } from '../portal.types';

const variants: Record<ServiceOrderStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  received: 'outline',
  in_progress: 'secondary',
  waiting_parts: 'secondary',
  finished: 'default',
  delivered: 'outline',
  cancelled: 'destructive',
};

export function OrderStatusBadge({ status }: { status: ServiceOrderStatus }) {
  return <Badge variant={variants[status]}>{orderStatusLabels[status]}</Badge>;
}
