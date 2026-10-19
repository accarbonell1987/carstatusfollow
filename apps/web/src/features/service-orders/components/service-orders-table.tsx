import { Button } from '@core/ui';
import { ChevronRightIcon } from 'lucide-react';

import { describeVehicle, type ServiceOrderSummary } from '../service-orders.types';

import { OrderStatusBadge } from './order-status-badge';

import { formatMoney } from '@/shared';
import { DataTable, type DataTableColumn } from '@/shared/components';

interface ServiceOrdersTableProps {
  orders: ServiceOrderSummary[];
  currency: string;
  isLoading: boolean;
  onOpen: (order: ServiceOrderSummary) => void;
}

const dateFormat = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' });

export function ServiceOrdersTable({
  orders,
  currency,
  isLoading,
  onOpen,
}: ServiceOrdersTableProps) {
  const columns: DataTableColumn<ServiceOrderSummary>[] = [
    {
      key: 'number',
      header: 'Nº',
      width: 'w-16',
      render: (order) => <span className="font-mono">#{order.number}</span>,
    },
    {
      key: 'vehicle',
      header: 'Vehículo',
      render: (order) => (
        <div className="flex flex-col">
          <span className="font-medium">{describeVehicle(order.vehicle)}</span>
          {order.complaint ? (
            <span className="text-muted-foreground line-clamp-1 text-xs">{order.complaint}</span>
          ) : null}
        </div>
      ),
    },
    { key: 'customer', header: 'Cliente', render: (order) => order.customer.name },
    {
      key: 'status',
      header: 'Estado',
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
      render: (order) => formatMoney(order.total, currency),
    },
    {
      key: 'open',
      header: '',
      align: 'right',
      width: 'w-12',
      render: (order) => (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Abrir orden ${String(order.number)}`}
          onClick={() => {
            onOpen(order);
          }}
        >
          <ChevronRightIcon />
        </Button>
      ),
    },
  ];

  return (
    <DataTable
      items={orders}
      columns={columns}
      getRowKey={(order) => order.id}
      loading={isLoading}
      emptyMessage="Todavía no hay órdenes que coincidan."
    />
  );
}
