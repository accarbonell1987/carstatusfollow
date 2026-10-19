import { Badge, Button } from '@core/ui';
import { LinkIcon, PencilIcon, Trash2Icon } from 'lucide-react';

import { customerKindLabels } from '../customers.constants';
import type { Customer } from '../customers.types';

import { DataTable, type DataTableColumn } from '@/shared/components';

interface CustomersTableProps {
  customers: Customer[];
  isLoading: boolean;
  onEdit?: ((customer: Customer) => void) | undefined;
  onDelete?: ((customer: Customer) => void) | undefined;
  /** Opens the customer's portal link to copy or send. */
  onSharePortal?: ((customer: Customer) => void) | undefined;
}

export function CustomersTable({
  customers,
  isLoading,
  onEdit,
  onDelete,
  onSharePortal,
}: CustomersTableProps) {
  const columns: DataTableColumn<Customer>[] = [
    {
      key: 'name',
      header: 'Nombre',
      render: (customer) => (
        <div className="flex flex-col">
          <span className="font-medium">{customer.name}</span>
          {customer.kind === 'company' ? (
            <span className="text-muted-foreground text-xs">{customerKindLabels.company}</span>
          ) : null}
        </div>
      ),
    },
    { key: 'phone', header: 'Teléfono', render: (customer) => customer.phone ?? '—' },
    { key: 'email', header: 'Email', render: (customer) => customer.email ?? '—' },
    {
      key: 'vehicles',
      header: 'Vehículos',
      align: 'right',
      render: (customer) => <Badge variant="secondary">{customer.vehicleCount}</Badge>,
    },
  ];

  if (onEdit || onDelete || onSharePortal) {
    columns.push({
      key: 'actions',
      header: '',
      align: 'right',
      width: 'w-32',
      render: (customer) => (
        <div className="flex justify-end gap-1">
          {onSharePortal ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Link del portal de ${customer.name}`}
              title="Link del portal del cliente"
              onClick={() => {
                onSharePortal(customer);
              }}
            >
              <LinkIcon />
            </Button>
          ) : null}
          {onEdit ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Editar ${customer.name}`}
              onClick={() => {
                onEdit(customer);
              }}
            >
              <PencilIcon />
            </Button>
          ) : null}
          {onDelete ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Borrar ${customer.name}`}
              onClick={() => {
                onDelete(customer);
              }}
            >
              <Trash2Icon />
            </Button>
          ) : null}
        </div>
      ),
    });
  }

  return (
    <DataTable
      items={customers}
      columns={columns}
      getRowKey={(customer) => customer.id}
      loading={isLoading}
      emptyMessage="Todavía no hay clientes que coincidan."
    />
  );
}
