import { Card, CardContent, CardHeader, CardTitle } from '@core/ui';

import { describeVehicle, type ServiceOrder } from '../service-orders.types';

import { OrderStatusBadge } from './order-status-badge';

const dateFormat = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

const numberFormat = new Intl.NumberFormat('es-AR');

export function OrderSummaryCard({ order }: { order: ServiceOrder }) {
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
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <CardTitle className="text-2xl">Orden #{order.number}</CardTitle>
        <OrderStatusBadge status={order.status} />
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
