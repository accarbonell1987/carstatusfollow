'use client';

import { Button, Card, CardContent, CardHeader, CardTitle } from '@core/ui';
import { PackageIcon, PencilIcon, PlusIcon, Trash2Icon, WrenchIcon } from 'lucide-react';

import { splitOrderCosts } from '../order-costs';
import { itemKindLabels } from '../service-orders.constants';
import type { ServiceOrder, ServiceOrderItem } from '../service-orders.types';

import { CostSplitBar } from './cost-split-bar';

import { formatMoney } from '@/shared';
import {
  DataTable,
  EmptyState,
  MoneyInput,
  type DataTableColumn,
  type DataTableRowAction,
} from '@/shared/components';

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
      mobile: 'title',
      render: (item) => {
        const KindIcon = item.kind === 'labor' ? WrenchIcon : PackageIcon;
        return (
          <div className="flex items-center gap-3">
            <span
              className="bg-muted text-muted-foreground flex size-8 shrink-0 items-center justify-center rounded-md"
              aria-hidden
            >
              <KindIcon className="size-4" />
            </span>
            <div className="flex flex-col">
              <span className="font-medium">{item.description}</span>
              <span className="text-muted-foreground text-xs">{itemKindLabels[item.kind]}</span>
            </div>
          </div>
        );
      },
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
      mobile: 'aside',
      render: (item) => formatMoney(item.lineTotal, currency),
    },
  ];

  const getRowActions = (item: ServiceOrderItem): DataTableRowAction[] => [
    {
      key: 'edit',
      label: 'Editar',
      icon: PencilIcon,
      isDisabled: isSaving,
      onSelect: () => {
        onEdit(item);
      },
    },
    {
      key: 'remove',
      label: 'Quitar',
      icon: Trash2Icon,
      isDestructive: true,
      isDisabled: isSaving,
      onSelect: () => {
        onRemove(item);
      },
    },
  ];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <CardTitle>Trabajos y repuestos</CardTitle>
        {isEditable ? (
          <Button
            size="sm"
            variant="outline"
            className="border-dashed"
            onClick={onAdd}
            disabled={isSaving}
          >
            <PlusIcon />
            Agregar ítem
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <CostSplitBar split={splitOrderCosts(order.items)} currency={currency} />
        <DataTable
          items={order.items}
          columns={columns}
          getRowKey={(item) => item.id}
          getRowLabel={(item) => item.description}
          rowActions={isEditable ? getRowActions : undefined}
          loading={false}
          empty={
            <EmptyState
              illustration="catalog"
              title="Todavía no hay trabajos ni repuestos"
              description={isEditable ? 'Sumalos con Agregar ítem.' : undefined}
            />
          }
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
                <MoneyInput
                  id="order-tax"
                  currency={currency}
                  className="w-36"
                  value={tax}
                  placeholder="0"
                  onChange={onTaxChange}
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
