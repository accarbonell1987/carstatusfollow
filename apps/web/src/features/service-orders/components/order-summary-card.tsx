import { Button, Card, CardContent, CardHeader, CardTitle } from '@core/ui';
import { LinkIcon } from 'lucide-react';

import { describeVehicle, type ServiceOrder } from '../service-orders.types';

import { OrderStatusBadge } from './order-status-badge';

import { VehicleThumbnail, WhatsAppButton } from '@/shared/components';

const dateFormat = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

const numberFormat = new Intl.NumberFormat('es-AR');

interface OrderSummaryCardProps {
  order: ServiceOrder;
  /** The vehicle's cover link, when it has one. */
  coverUrl?: string | undefined;
  /** What to tell the customer about the order; the button opens WhatsApp with it. */
  customerMessage: string;
  /** Opens the customer's portal link to copy or send. */
  onSharePortal?: (() => void) | undefined;
}

export function OrderSummaryCard({
  order,
  coverUrl,
  customerMessage,
  onSharePortal,
}: OrderSummaryCardProps) {
  const facts = [
    { label: 'Vehículo', value: describeVehicle(order.vehicle) },
    {
      label: 'Cliente',
      value: order.customer.phone
        ? `${order.customer.name} · ${order.customer.phone}`
        : order.customer.name,
    },
    {
      label: 'Kilometraje',
      value: order.odometerIn === null ? '—' : numberFormat.format(order.odometerIn),
    },
    { label: 'Abierta', value: dateFormat.format(new Date(order.openedAt)) },
    ...(order.finishedAt
      ? [{ label: 'Terminada', value: dateFormat.format(new Date(order.finishedAt)) }]
      : []),
    ...(order.deliveredAt
      ? [{ label: 'Entregada', value: dateFormat.format(new Date(order.deliveredAt)) }]
      : []),
  ];

  return (
    <Card>
      {/* On a phone the buttons go under the title instead of squeezing next to it. */}
      <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <VehicleThumbnail url={coverUrl} size="lg" />
          <div className="flex flex-wrap items-center gap-3">
            <CardTitle className="text-2xl">Orden #{order.number}</CardTitle>
            <OrderStatusBadge status={order.status} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onSharePortal ? (
            <Button variant="outline" size="sm" onClick={onSharePortal}>
              <LinkIcon />
              Link del portal
            </Button>
          ) : null}
          <WhatsAppButton phone={order.customer.phone} message={customerMessage} />
        </div>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt className="text-muted-foreground text-xs">{fact.label}</dt>
              <dd className="font-medium">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
