import { PencilIcon, Trash2Icon } from 'lucide-react';

import type { ServiceType } from '../service-types.types';

import {
  CatalogPrice,
  DataTable,
  ListEmptyState,
  pickRowActions,
  type DataTableColumn,
  type DataTableRowAction,
} from '@/shared/components';

interface ServiceTypesTableProps {
  serviceTypes: ServiceType[];
  currency: string;
  isLoading: boolean;
  /** A search or filter is on: an empty list then says nothing matched. */
  isFiltered: boolean;
  onEdit?: ((serviceType: ServiceType) => void) | undefined;
  onDelete?: ((serviceType: ServiceType) => void) | undefined;
}

export function ServiceTypesTable({
  serviceTypes,
  currency,
  isLoading,
  isFiltered,
  onEdit,
  onDelete,
}: ServiceTypesTableProps) {
  const columns: DataTableColumn<ServiceType>[] = [
    {
      key: 'name',
      header: 'Servicio',
      mobile: 'title',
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
      mobile: 'aside',
      render: (serviceType) => (
        <CatalogPrice amount={serviceType.defaultLaborPrice} currency={currency} />
      ),
    },
  ];

  const getRowActions = (serviceType: ServiceType): DataTableRowAction[] =>
    pickRowActions(
      onEdit
        ? {
            key: 'edit',
            label: 'Editar',
            icon: PencilIcon,
            onSelect: () => {
              onEdit(serviceType);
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
              onDelete(serviceType);
            },
          }
        : null
    );

  return (
    <DataTable
      items={serviceTypes}
      columns={columns}
      getRowKey={(serviceType) => serviceType.id}
      getRowLabel={(serviceType) => serviceType.name}
      rowActions={onEdit || onDelete ? getRowActions : undefined}
      loading={isLoading}
      empty={
        <ListEmptyState
          isFiltered={isFiltered}
          illustration="catalog"
          title="Todavía no hay servicios"
          description="Cargalos con Nuevo servicio o sumá el catálogo sugerido."
        />
      }
    />
  );
}
