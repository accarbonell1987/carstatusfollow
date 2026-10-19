import { Button } from '@core/ui';
import { PencilIcon, Trash2Icon } from 'lucide-react';

import type { Part } from '../parts.types';

import { CatalogPrice, DataTable, type DataTableColumn } from '@/shared/components';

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
      render: (part) => (part.sku ? <span className="font-mono">{part.sku}</span> : '—'),
    },
    {
      key: 'price',
      header: 'Precio',
      align: 'right',
      render: (part) => <CatalogPrice amount={part.unitPrice} currency={currency} />,
    },
  ];

  if (onEdit || onDelete) {
    columns.push({
      key: 'actions',
      header: '',
      align: 'right',
      width: 'w-24',
      render: (part) => (
        <div className="flex justify-end gap-1">
          {onEdit ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Editar ${part.name}`}
              onClick={() => {
                onEdit(part);
              }}
            >
              <PencilIcon />
            </Button>
          ) : null}
          {onDelete ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Borrar ${part.name}`}
              onClick={() => {
                onDelete(part);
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
      items={parts}
      columns={columns}
      getRowKey={(part) => part.id}
      loading={isLoading}
      emptyMessage="Todavía no hay repuestos que coincidan."
    />
  );
}
