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
  /** Small secondary actions under the buttons: WhatsApp, cancel the order. */
  links?: ReactNode;
}

/** Who the order is for, the stage it is in and the next step, always at the top. */
export function OrderHeaderCard({
  order,
  subtitle,
  stages,
  coverUrl,
  actions,
  links,
}: OrderHeaderCardProps) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-4 pt-6 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <VehicleThumbnail url={coverUrl} size="lg" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl leading-none font-semibold">Orden #{order.number}</h1>
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="text-muted-foreground text-sm">{subtitle}</p>
            <div className="mt-2 hidden max-w-xl lg:block">
              <OrderStepper stages={stages} />
            </div>
          </div>
        </div>
        <div className="lg:hidden">
          <OrderProgressBar stages={stages} />
        </div>
        <div className="flex shrink-0 flex-col items-stretch gap-2 lg:items-end">
          <div className="hidden lg:block">{actions}</div>
          {links ? (
            <div className="flex flex-wrap items-center gap-1 lg:justify-end">{links}</div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
