import { Badge, Button } from '@core/ui';
import { PencilIcon, Trash2Icon } from 'lucide-react';

import { usageUnitShortLabels, vehicleTypeLabels } from '../vehicles.constants';
import type { Vehicle } from '../vehicles.types';

import { DataTable, type DataTableColumn } from '@/shared/components';

interface VehiclesTableProps {
  vehicles: Vehicle[];
  isLoading: boolean;
  onEdit?: ((vehicle: Vehicle) => void) | undefined;
  onDelete?: ((vehicle: Vehicle) => void) | undefined;
}

const numberFormat = new Intl.NumberFormat('es-AR');

export function VehiclesTable({ vehicles, isLoading, onEdit, onDelete }: VehiclesTableProps) {
  const columns: DataTableColumn<Vehicle>[] = [
    {
      key: 'plate',
      header: 'Patente',
      render: (vehicle) =>
        vehicle.plate ? (
          <span className="font-mono font-medium">{vehicle.plate}</span>
        ) : (
          <span className="text-muted-foreground">Sin patente</span>
        ),
    },
    {
      key: 'vehicle',
      header: 'Vehículo',
      render: (vehicle) => (
        <div className="flex flex-col">
          <span className="font-medium">
            {vehicle.make} {vehicle.model}
            {vehicle.year === null ? '' : ` ${String(vehicle.year)}`}
          </span>
          <span className="text-muted-foreground text-xs">{vehicleTypeLabels[vehicle.type]}</span>
        </div>
      ),
    },
    {
      key: 'owner',
      header: 'Dueño',
      render: (vehicle) => (
        <div className="flex flex-col">
          <span>{vehicle.customer.name}</span>
          {vehicle.customer.phone ? (
            <span className="text-muted-foreground text-xs">{vehicle.customer.phone}</span>
          ) : null}
        </div>
      ),
    },
    {
      key: 'odometer',
      header: 'Uso',
      align: 'right',
      render: (vehicle) => (
        <Badge variant="secondary">
          {numberFormat.format(vehicle.currentOdometer)} {usageUnitShortLabels[vehicle.usageUnit]}
        </Badge>
      ),
    },
  ];

  if (onEdit || onDelete) {
    columns.push({
      key: 'actions',
      header: '',
      align: 'right',
      width: 'w-24',
      render: (vehicle) => (
        <div className="flex justify-end gap-1">
          {onEdit ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Editar ${vehicle.make} ${vehicle.model}`}
              onClick={() => {
                onEdit(vehicle);
              }}
            >
              <PencilIcon />
            </Button>
          ) : null}
          {onDelete ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Borrar ${vehicle.make} ${vehicle.model}`}
              onClick={() => {
                onDelete(vehicle);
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
      items={vehicles}
      columns={columns}
      getRowKey={(vehicle) => vehicle.id}
      loading={isLoading}
      emptyMessage="Todavía no hay vehículos que coincidan."
    />
  );
}
