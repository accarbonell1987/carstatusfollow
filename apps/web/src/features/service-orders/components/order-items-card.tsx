'use client';

import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@core/ui';
import { PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react';

import { itemKindLabels } from '../service-orders.constants';
import type { ServiceOrder, ServiceOrderItem } from '../service-orders.types';

import { formatMoney } from '@/shared';
import { DataTable, type DataTableColumn } from '@/shared/components';

interface OrderItemsCardProps {
  order: ServiceOrder;
  currency: string;
  isEditable: boolean;
  isSaving: boolean;
  tax: string;
  isTaxDirty: boolean;
  isTaxValid: boolean;
  onTaxChange: (tax: string) => void;
  onTaxSave: () => void;
  onAdd: () => void;
  onEdit: (item: ServiceOrderItem) => void;
  onRemove: (item: ServiceOrderItem) => void;
}

const quantityFormat = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });

export function OrderItemsCard({
  order,
  currency,
  isEditable,
  isSaving,
  tax,
  isTaxDirty,
  isTaxValid,
  onTaxChange,
  onTaxSave,
  onAdd,
  onEdit,
  onRemove,
}: OrderItemsCardProps) {
  const columns: DataTableColumn<ServiceOrderItem>[] = [
    {
      key: 'description',
      header: 'Ítem',
      render: (item) => (
        <div className="flex flex-col">
          <span className="font-medium">{item.description}</span>
          <span className="text-muted-foreground text-xs">{itemKindLabels[item.kind]}</span>
        </div>
      ),
    },
    {
      key: 'quantity',
      header: 'Cant.',
      align: 'right',
      render: (item) => quantityFormat.format(item.quantity),
    },
    {
      key: 'unitPrice',
      header: 'Precio',
      align: 'right',
      render: (item) => formatMoney(item.unitPrice, currency),
    },
    {
      key: 'lineTotal',
      header: 'Subtotal',
      align: 'right',
      render: (item) => formatMoney(item.lineTotal, currency),
    },
  ];

  if (isEditable) {
    columns.push({
      key: 'actions',
      header: '',
      align: 'right',
      width: 'w-24',
      render: (item) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Editar ${item.description}`}
            disabled={isSaving}
            onClick={() => {
              onEdit(item);
            }}
          >
            <PencilIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Quitar ${item.description}`}
            disabled={isSaving}
            onClick={() => {
              onRemove(item);
            }}
          >
            <Trash2Icon />
          </Button>
        </div>
      ),
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <CardTitle>Trabajos y repuestos</CardTitle>
        {isEditable ? (
          <Button size="sm" onClick={onAdd} disabled={isSaving}>
            <PlusIcon />
            Agregar ítem
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <DataTable
          items={order.items}
          columns={columns}
          getRowKey={(item) => item.id}
          loading={false}
          emptyMessage="Todavía no hay trabajos ni repuestos cargados."
        />
        <dl className="ml-auto grid w-full max-w-xs grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd className="text-right">{formatMoney(order.subtotal, currency)}</dd>
          <dt className="text-muted-foreground">
            <label htmlFor="order-tax">Impuestos</label>
          </dt>
          <dd className="flex justify-end gap-2">
            {isEditable ? (
              <>
                <Input
                  id="order-tax"
                  inputMode="decimal"
                  className="h-8 w-28 text-right"
                  value={tax}
                  placeholder="0"
                  onChange={(event) => {
                    onTaxChange(event.target.value);
                  }}
                />
                {isTaxDirty ? (
                  <Button size="sm" onClick={onTaxSave} disabled={!isTaxValid || isSaving}>
                    Aplicar
                  </Button>
                ) : null}
              </>
            ) : (
              formatMoney(order.tax, currency)
            )}
          </dd>
          <dt className="font-semibold">Total</dt>
          <dd className="text-right text-lg font-semibold">{formatMoney(order.total, currency)}</dd>
        </dl>
      </CardContent>
    </Card>
  );
}
