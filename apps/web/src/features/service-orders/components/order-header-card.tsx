import { Card, CardContent } from '@core/ui';
import type { ReactNode } from 'react';

import type { OrderStages } from '../order-stages';
import type { ServiceOrder } from '../service-orders.types';

import { OrderStatusBadge } from './order-status-badge';
import { OrderProgressBar, OrderStepper } from './order-stepper';

import { VehicleThumbnail } from '@/shared/components';

interface OrderHeaderCardProps {
  order: Pick<ServiceOrder, 'number' | 'status'>;
  subtitle: string;
  stages: OrderStages;
  /** The vehicle's cover link, when it has one. */
  coverUrl?: string | undefined;
  /** The status buttons; on a phone they live in the bottom bar instead. */
  actions: ReactNode;
}

/** Who the order is for, the stage it is in and the next step, always at the top. */
export function OrderHeaderCard({
  order,
  subtitle,
  stages,
  coverUrl,
  actions,
}: OrderHeaderCardProps) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-5 pt-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <VehicleThumbnail url={coverUrl} size="lg" />
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl leading-none font-semibold">Orden #{order.number}</h1>
                <OrderStatusBadge status={order.status} />
              </div>
              <p className="text-muted-foreground text-sm">{subtitle}</p>
            </div>
          </div>
          <div className="hidden shrink-0 lg:block">{actions}</div>
        </div>
        <div className="hidden lg:block">
          <OrderStepper stages={stages} />
        </div>
        <div className="lg:hidden">
          <OrderProgressBar stages={stages} />
        </div>
      </CardContent>
    </Card>
  );
}
