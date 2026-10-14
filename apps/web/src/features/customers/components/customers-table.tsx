import { Badge, Button } from '@core/ui';
import { PencilIcon, Trash2Icon } from 'lucide-react';

import { customerKindLabels } from '../customers.constants';
import type { Customer } from '../customers.types';

import { DataTable, type DataTableColumn } from '@/shared/components';

interface CustomersTableProps {
  customers: Customer[];
  isLoading: boolean;
  onEdit?: ((customer: Customer) => void) | undefined;
  onDelete?: ((customer: Customer) => void) | undefined;
}

export function CustomersTable({ customers, isLoading, onEdit, onDelete }: CustomersTableProps) {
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

  if (onEdit || onDelete) {
    columns.push({
      key: 'actions',
      header: '',
      align: 'right',
      width: 'w-24',
      render: (customer) => (
        <div className="flex justify-end gap-1">
          {onEdit ? (
            <Button
              variant="ghost"
              size="icon"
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
              size="icon"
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
