import { Button } from '@core/ui';
import { PencilIcon, Trash2Icon } from 'lucide-react';

import type { ServiceType } from '../service-types.types';

import { CatalogPrice, DataTable, type DataTableColumn } from '@/shared/components';

interface ServiceTypesTableProps {
  serviceTypes: ServiceType[];
  currency: string;
  isLoading: boolean;
  onEdit?: ((serviceType: ServiceType) => void) | undefined;
  onDelete?: ((serviceType: ServiceType) => void) | undefined;
}

export function ServiceTypesTable({
  serviceTypes,
  currency,
  isLoading,
  onEdit,
  onDelete,
}: ServiceTypesTableProps) {
  const columns: DataTableColumn<ServiceType>[] = [
    {
      key: 'name',
      header: 'Servicio',
      render: (serviceType) => (
        <div className="flex flex-col">
          <span className="font-medium">{serviceType.name}</span>
          {serviceType.description ? (
            <span className="text-muted-foreground line-clamp-1 text-xs">
              {serviceType.description}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Mano de obra',
      align: 'right',
      render: (serviceType) => (
        <CatalogPrice amount={serviceType.defaultLaborPrice} currency={currency} />
      ),
    },
  ];

  if (onEdit || onDelete) {
    columns.push({
      key: 'actions',
      header: '',
      align: 'right',
      width: 'w-24',
      render: (serviceType) => (
        <div className="flex justify-end gap-1">
          {onEdit ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Editar ${serviceType.name}`}
              onClick={() => {
                onEdit(serviceType);
              }}
            >
              <PencilIcon />
            </Button>
          ) : null}
          {onDelete ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Borrar ${serviceType.name}`}
              onClick={() => {
                onDelete(serviceType);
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
      items={serviceTypes}
      columns={columns}
      getRowKey={(serviceType) => serviceType.id}
      loading={isLoading}
      emptyMessage="Todavía no hay servicios que coincidan."
    />
  );
}
