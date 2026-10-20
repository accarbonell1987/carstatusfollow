import { Badge } from '@core/ui';
import { FileDownIcon, PencilIcon, QrCodeIcon, Trash2Icon } from 'lucide-react';

import { usageUnitShortLabels, vehicleTypeLabels } from '../vehicles.constants';
import type { Vehicle } from '../vehicles.types';

import { routes } from '@/shared';
import {
  DataTable,
  ListEmptyState,
  pickRowActions,
  VehicleThumbnail,
  type DataTableColumn,
  type DataTableRowAction,
} from '@/shared/components';

interface VehiclesTableProps {
  vehicles: Vehicle[];
  /** Each vehicle's cover link, by vehicle id. */
  covers: Record<string, string>;
  isLoading: boolean;
  /** A search or filter is on: an empty list then says nothing matched. */
  isFiltered: boolean;
  onEdit?: ((vehicle: Vehicle) => void) | undefined;
  onDelete?: ((vehicle: Vehicle) => void) | undefined;
  onDownloadHistory: (vehicle: Vehicle) => void;
  downloadingId: string | null;
  /** The QR sticker for the customer portal; without it, no sticker is offered. */
  onDownloadSticker?: ((vehicle: Vehicle) => void) | undefined;
  downloadingStickerId: string | null;
}

const numberFormat = new Intl.NumberFormat('es-AR');

function describeVehicle(vehicle: Vehicle): string {
  return `${vehicle.make} ${vehicle.model}`;
}

export function VehiclesTable({
  vehicles,
  covers,
  isLoading,
  isFiltered,
  onEdit,
  onDelete,
  onDownloadHistory,
  downloadingId,
  onDownloadSticker,
  downloadingStickerId,
}: VehiclesTableProps) {
  const columns: DataTableColumn<Vehicle>[] = [
    {
      key: 'plate',
      header: 'Patente',
      mobile: 'aside',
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
      mobile: 'title',
      render: (vehicle) => (
        <div className="flex items-center gap-3">
          <VehicleThumbnail url={covers[vehicle.id]} />
          <div className="flex flex-col">
            <span className="font-medium">
              {describeVehicle(vehicle)}
              {vehicle.year === null ? '' : ` ${String(vehicle.year)}`}
            </span>
            <span className="text-muted-foreground text-xs">{vehicleTypeLabels[vehicle.type]}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'owner',
      header: 'Dueño',
      mobile: 'detail',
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
      mobile: 'detail',
      render: (vehicle) => (
        <Badge variant="secondary">
          {numberFormat.format(vehicle.currentOdometer)} {usageUnitShortLabels[vehicle.usageUnit]}
        </Badge>
      ),
    },
  ];

  const getRowActions = (vehicle: Vehicle): DataTableRowAction[] =>
    pickRowActions(
      {
        key: 'history',
        label: 'Descargar historial',
        title: 'Descargar historial (PDF)',
        icon: FileDownIcon,
        isDisabled: downloadingId === vehicle.id,
        onSelect: () => {
          onDownloadHistory(vehicle);
        },
      },
      onDownloadSticker
        ? {
            key: 'sticker',
            label: 'Etiqueta QR',
            title: 'Etiqueta QR para el portal del cliente (PDF)',
            icon: QrCodeIcon,
            isDisabled: downloadingStickerId === vehicle.id,
            onSelect: () => {
              onDownloadSticker(vehicle);
            },
          }
        : null,
      onEdit
        ? {
            key: 'edit',
            label: 'Editar',
            icon: PencilIcon,
            onSelect: () => {
              onEdit(vehicle);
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
              onDelete(vehicle);
            },
          }
        : null
    );

  return (
    <DataTable
      items={vehicles}
      columns={columns}
      getRowKey={(vehicle) => vehicle.id}
      getRowLabel={(vehicle) => vehicle.plate ?? describeVehicle(vehicle)}
      getRowHref={(vehicle) => routes.vehicle(vehicle.id)}
      rowActions={getRowActions}
      loading={isLoading}
      empty={
        <ListEmptyState
          isFiltered={isFiltered}
          illustration="vehicles"
          title="Todavía no hay vehículos"
          description="Cargá el primero con Nuevo vehículo: hace falta el dueño y una foto."
        />
      }
    />
  );
}
