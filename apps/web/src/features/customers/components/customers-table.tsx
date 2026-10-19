import { Badge } from '@core/ui';
import { LinkIcon, PencilIcon, Trash2Icon } from 'lucide-react';

import { customerKindLabels } from '../customers.constants';
import type { Customer } from '../customers.types';

import { routes } from '@/shared';
import {
  DataTable,
  ListEmptyState,
  pickRowActions,
  type DataTableColumn,
  type DataTableRowAction,
} from '@/shared/components';

interface CustomersTableProps {
  customers: Customer[];
  isLoading: boolean;
  /** A search or filter is on: an empty list then says nothing matched. */
  isFiltered: boolean;
  onEdit?: ((customer: Customer) => void) | undefined;
  onDelete?: ((customer: Customer) => void) | undefined;
  /** Opens the customer's portal link to copy or send. */
  onSharePortal?: ((customer: Customer) => void) | undefined;
}

export function CustomersTable({
  customers,
  isLoading,
  isFiltered,
  onEdit,
  onDelete,
  onSharePortal,
}: CustomersTableProps) {
  const columns: DataTableColumn<Customer>[] = [
    {
      key: 'name',
      header: 'Nombre',
      mobile: 'title',
      render: (customer) => (
        <div className="flex flex-col">
          <span className="font-medium">{customer.name}</span>
          {customer.kind === 'company' ? (
            <span className="text-muted-foreground text-xs">{customerKindLabels.company}</span>
          ) : null}
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Teléfono',
      mobile: 'detail',
      render: (customer) => customer.phone ?? '—',
    },
    {
      key: 'email',
      header: 'Email',
      mobile: 'detail',
      render: (customer) => customer.email ?? '—',
    },
    {
      key: 'vehicles',
      header: 'Vehículos',
      align: 'right',
      mobile: 'aside',
      render: (customer) => <Badge variant="secondary">{customer.vehicleCount}</Badge>,
    },
  ];

  const getRowActions = (customer: Customer): DataTableRowAction[] =>
    pickRowActions(
      onSharePortal
        ? {
            key: 'portal',
            label: 'Link del portal',
            title: 'Link del portal del cliente',
            icon: LinkIcon,
            onSelect: () => {
              onSharePortal(customer);
            },
          }
        : null,
      onEdit
        ? {
            key: 'edit',
            label: 'Editar',
            icon: PencilIcon,
            onSelect: () => {
              onEdit(customer);
            },
          }
        : null,
      onDelete
        ? {
            key: 'delete',
            label: 'Borrar',
            icon: Trash2Icon,
            isDestructive: true,
            onSelect: () => {
              onDelete(customer);
            },
          }
        : null
    );

  return (
    <DataTable
      items={customers}
      columns={columns}
      getRowKey={(customer) => customer.id}
      getRowLabel={(customer) => customer.name}
      // No customer page yet: the row opens their orders, like "Ver órdenes" elsewhere.
      getRowHref={(customer) => routes.customerHistory(customer.id)}
      rowActions={onEdit || onDelete || onSharePortal ? getRowActions : undefined}
      loading={isLoading}
      empty={
        <ListEmptyState
          isFiltered={isFiltered}
          illustration="customers"
          title="Todavía no hay clientes"
          description="Cargá el primero con Nuevo cliente, o al abrir una orden."
        />
      }
    />
  );
}
