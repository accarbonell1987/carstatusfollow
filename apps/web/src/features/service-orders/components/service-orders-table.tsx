import { describeVehicle, type ServiceOrderSummary } from '../service-orders.types';

import { OrderStatusBadge } from './order-status-badge';

import { formatMoney, routes } from '@/shared';
import {
  DataTable,
  ListEmptyState,
  VehicleThumbnail,
  type DataTableColumn,
} from '@/shared/components';

interface ServiceOrdersTableProps {
  orders: ServiceOrderSummary[];
  /** Each vehicle's cover link, by vehicle id. */
  covers: Record<string, string>;
  currency: string;
  isLoading: boolean;
  /** A search or filter is on: an empty list then says nothing matched. */
  isFiltered: boolean;
}

const dateFormat = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' });

export function ServiceOrdersTable({
  orders,
  covers,
  currency,
  isLoading,
  isFiltered,
}: ServiceOrdersTableProps) {
  const columns: DataTableColumn<ServiceOrderSummary>[] = [
    {
      key: 'number',
      header: 'Nº',
      width: 'w-16',
      mobile: 'aside',
      render: (order) => <span className="font-mono">#{order.number}</span>,
    },
    {
      key: 'vehicle',
      header: 'Vehículo',
      mobile: 'title',
      render: (order) => (
        <div className="flex items-center gap-3">
          <VehicleThumbnail url={covers[order.vehicle.id]} />
          <div className="flex min-w-0 flex-col">
            <span className="font-medium">{describeVehicle(order.vehicle)}</span>
            {order.complaint ? (
              <span className="text-muted-foreground line-clamp-1 text-xs">{order.complaint}</span>
            ) : null}
          </div>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Cliente',
      mobile: 'detail',
      render: (order) => order.customer.name,
    },
    {
      key: 'status',
      header: 'Estado',
      mobile: 'aside',
      render: (order) => <OrderStatusBadge status={order.status} />,
    },
    {
      key: 'openedAt',
      header: 'Abierta',
      render: (order) => dateFormat.format(new Date(order.openedAt)),
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      mobile: 'detail',
      render: (order) => formatMoney(order.total, currency),
    },
  ];

  return (
    <DataTable
      items={orders}
      columns={columns}
      getRowKey={(order) => order.id}
      getRowLabel={(order) => `orden ${String(order.number)}`}
      getRowHref={(order) => routes.serviceOrder(order.id)}
      loading={isLoading}
      empty={
        <ListEmptyState
          isFiltered={isFiltered}
          illustration="orders"
          title="Todavía no hay órdenes"
          description="Cuando entra un vehículo al taller, abrile una orden con Nueva orden."
        />
      }
    />
  );
}
