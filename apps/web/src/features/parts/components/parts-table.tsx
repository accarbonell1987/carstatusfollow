import { PencilIcon, Trash2Icon } from 'lucide-react';

import type { Part } from '../parts.types';

import {
  CatalogPrice,
  DataTable,
  pickRowActions,
  type DataTableColumn,
  type DataTableRowAction,
} from '@/shared/components';

interface PartsTableProps {
  parts: Part[];
  currency: string;
  isLoading: boolean;
  onEdit?: ((part: Part) => void) | undefined;
  onDelete?: ((part: Part) => void) | undefined;
}

export function PartsTable({ parts, currency, isLoading, onEdit, onDelete }: PartsTableProps) {
  const columns: DataTableColumn<Part>[] = [
    {
      key: 'name',
      header: 'Repuesto',
      mobile: 'title',
      render: (part) => (
        <div className="flex flex-col">
          <span className="font-medium">{part.name}</span>
          {part.brand ? <span className="text-muted-foreground text-xs">{part.brand}</span> : null}
        </div>
      ),
    },
    {
      key: 'sku',
      header: 'Código',
      mobile: 'detail',
      render: (part) => (part.sku ? <span className="font-mono">{part.sku}</span> : '—'),
    },
    {
      key: 'price',
      header: 'Precio',
      align: 'right',
      mobile: 'aside',
      render: (part) => <CatalogPrice amount={part.unitPrice} currency={currency} />,
    },
  ];

  const getRowActions = (part: Part): DataTableRowAction[] =>
    pickRowActions(
      onEdit
        ? {
            key: 'edit',
            label: 'Editar',
            icon: PencilIcon,
            onSelect: () => {
              onEdit(part);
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
              onDelete(part);
            },
          }
        : null
    );

  return (
    <DataTable
      items={parts}
      columns={columns}
      getRowKey={(part) => part.id}
      getRowLabel={(part) => part.name}
      rowActions={onEdit || onDelete ? getRowActions : undefined}
      loading={isLoading}
      emptyMessage="Todavía no hay repuestos que coincidan."
    />
  );
}
