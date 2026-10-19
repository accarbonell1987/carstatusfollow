import { Badge, Button } from '@core/ui';
import { ChevronRightIcon, FileDownIcon, PencilIcon, QrCodeIcon, Trash2Icon } from 'lucide-react';

import { usageUnitShortLabels, vehicleTypeLabels } from '../vehicles.constants';
import type { Vehicle } from '../vehicles.types';

import { DataTable, type DataTableColumn } from '@/shared/components';

interface VehiclesTableProps {
  vehicles: Vehicle[];
  isLoading: boolean;
  /** Opens the vehicle's page, where its photos are. */
  onOpen: (vehicle: Vehicle) => void;
  onEdit?: ((vehicle: Vehicle) => void) | undefined;
  onDelete?: ((vehicle: Vehicle) => void) | undefined;
  onDownloadHistory: (vehicle: Vehicle) => void;
  downloadingId: string | null;
  /** The QR sticker for the customer portal. */
  onDownloadSticker: (vehicle: Vehicle) => void;
  downloadingStickerId: string | null;
}

const numberFormat = new Intl.NumberFormat('es-AR');

export function VehiclesTable({
  vehicles,
  isLoading,
  onOpen,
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

  columns.push({
    key: 'actions',
    header: '',
    align: 'right',
    width: 'w-48',
    render: (vehicle) => (
      <div className="flex justify-end gap-1">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Descargar historial de ${vehicle.make} ${vehicle.model}`}
          title="Descargar historial (PDF)"
          disabled={downloadingId === vehicle.id}
          onClick={() => {
            onDownloadHistory(vehicle);
          }}
        >
          <FileDownIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Descargar etiqueta QR de ${vehicle.make} ${vehicle.model}`}
          title="Etiqueta QR para el portal del cliente (PDF)"
          disabled={downloadingStickerId === vehicle.id}
          onClick={() => {
            onDownloadSticker(vehicle);
          }}
        >
          <QrCodeIcon />
        </Button>
        {onEdit ? (
          <Button
            variant="ghost"
            size="icon-sm"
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
            size="icon-sm"
            aria-label={`Borrar ${vehicle.make} ${vehicle.model}`}
            onClick={() => {
              onDelete(vehicle);
            }}
          >
            <Trash2Icon />
          </Button>
        ) : null}
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Abrir ${vehicle.make} ${vehicle.model}`}
          title="Ver vehículo y fotos"
          onClick={() => {
            onOpen(vehicle);
          }}
        >
          <ChevronRightIcon />
        </Button>
      </div>
    ),
  });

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
