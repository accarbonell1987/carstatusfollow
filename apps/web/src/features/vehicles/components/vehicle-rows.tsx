import { Button, cn } from '@core/ui';
import { HistoryIcon, PlusIcon } from 'lucide-react';
import Link from 'next/link';

import { describeStanding, describeVehicleName } from '../vehicle-list';
import { usageUnitShortLabels } from '../vehicles.constants';
import type { Vehicle } from '../vehicles.types';

import { routes } from '@/shared';
import {
  InitialsAvatar,
  ListEmptyState,
  RowActionsMenu,
  StatusBadge,
  VehicleThumbnail,
  type DataTableRowAction,
} from '@/shared/components';

const numberFormat = new Intl.NumberFormat('es-AR');

export interface VehicleCollectionProps {
  vehicles: Vehicle[];
  /** Each vehicle's cover link, by vehicle id. */
  covers: Record<string, string>;
  selectedId: string | null;
  onSelect: (vehicle: Vehicle) => void;
  /** The ⋯ menu of each vehicle: QR sticker, PDF, edit, delete. */
  getMenuActions: (vehicle: Vehicle) => DataTableRowAction[];
  canStartReception: boolean;
  isLoading: boolean;
  isFiltered: boolean;
  now: Date;
}

/** One line per vehicle: who owns it, how far it went and where it stands with the shop. */
export function VehicleRows({
  vehicles,
  covers,
  selectedId,
  onSelect,
  getMenuActions,
  canStartReception,
  isLoading,
  isFiltered,
  now,
}: VehicleCollectionProps) {
  if (vehicles.length === 0) {
    return <VehiclesEmpty isLoading={isLoading} isFiltered={isFiltered} />;
  }

  return (
    <ul className="flex flex-col gap-2" aria-label="Vehículos">
      {vehicles.map((vehicle) => {
        const standing = describeStanding(vehicle, now);
        const name = describeVehicleName(vehicle);
        const isSelected = vehicle.id === selectedId;
        return (
          <li
            key={vehicle.id}
            className={cn(
              'bg-card flex items-center gap-2 rounded-lg border pr-2 transition-colors',
              isSelected ? 'border-primary ring-ring/20 ring-2' : 'hover:bg-muted/50'
            )}
          >
            <button
              type="button"
              className="focus-visible:ring-ring grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-l-lg p-2 text-left outline-none focus-visible:ring-2 sm:grid-cols-[auto_minmax(0,1.3fr)_minmax(0,1fr)_auto]"
              aria-pressed={isSelected}
              onClick={() => {
                onSelect(vehicle);
              }}
            >
              <VehicleThumbnail url={covers[vehicle.id]} size="md" />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate font-medium">{name}</span>
                <span className="text-muted-foreground truncate text-xs">
                  {vehicle.plate ? (
                    <span className="font-mono">{vehicle.plate}</span>
                  ) : (
                    'Sin patente'
                  )}
                  {' · '}
                  {numberFormat.format(vehicle.currentOdometer)}{' '}
                  {usageUnitShortLabels[vehicle.usageUnit]}
                </span>
                <span className="sm:hidden">
                  <StatusBadge tone={standing.tone}>{standing.label}</StatusBadge>
                </span>
              </span>
              <span className="hidden min-w-0 items-center gap-2 sm:flex">
                <InitialsAvatar name={vehicle.customer.name} size="sm" />
                <span className="truncate text-sm">{vehicle.customer.name}</span>
              </span>
              <span className="hidden sm:block">
                <StatusBadge tone={standing.tone}>{standing.label}</StatusBadge>
              </span>
            </button>
            <span className="flex shrink-0 items-center gap-1">
              {canStartReception ? (
                <Button variant="ghost" size="icon-sm" asChild>
                  <Link
                    href={routes.newReceptionFor(vehicle.id)}
                    aria-label={`Nueva recepción · ${name}`}
                    title="Nueva recepción"
                  >
                    <PlusIcon />
                  </Link>
                </Button>
              ) : null}
              <Button variant="ghost" size="icon-sm" asChild className="hidden sm:inline-flex">
                <Link
                  href={routes.vehicleHistory(vehicle.id)}
                  aria-label={`Historial · ${name}`}
                  title="Historial"
                >
                  <HistoryIcon />
                </Link>
              </Button>
              <RowActionsMenu actions={getMenuActions(vehicle)} rowLabel={vehicle.plate ?? name} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** The cover of each vehicle in a grid, for finding one by how it looks. */
export function VehiclePhotoGrid({
  vehicles,
  covers,
  selectedId,
  onSelect,
  isLoading,
  isFiltered,
  now,
}: VehicleCollectionProps) {
  if (vehicles.length === 0) {
    return <VehiclesEmpty isLoading={isLoading} isFiltered={isFiltered} />;
  }

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4" aria-label="Vehículos">
      {vehicles.map((vehicle) => {
        const standing = describeStanding(vehicle, now);
        const isSelected = vehicle.id === selectedId;
        return (
          <li key={vehicle.id}>
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                onSelect(vehicle);
              }}
              className={cn(
                'bg-card flex w-full flex-col overflow-hidden rounded-lg border text-left transition-colors',
                isSelected ? 'border-primary ring-ring/20 ring-2' : 'hover:bg-muted/50'
              )}
            >
              <VehicleThumbnail
                url={covers[vehicle.id]}
                size="fill"
                className="aspect-[4/3] rounded-none"
              />
              <span className="flex flex-col gap-1 p-3">
                <span className="truncate text-sm font-medium">{describeVehicleName(vehicle)}</span>
                <span className="text-muted-foreground truncate text-xs">
                  {vehicle.plate ? (
                    <span className="font-mono">{vehicle.plate}</span>
                  ) : (
                    'Sin patente'
                  )}
                  {' · '}
                  {vehicle.customer.name}
                </span>
                <span>
                  <StatusBadge tone={standing.tone}>{standing.label}</StatusBadge>
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function VehiclesEmpty({ isLoading, isFiltered }: { isLoading: boolean; isFiltered: boolean }) {
  if (isLoading) {
    return <p className="text-muted-foreground py-8 text-center text-sm">Buscando…</p>;
  }
  return (
    <ListEmptyState
      isFiltered={isFiltered}
      illustration="vehicles"
      title="Todavía no hay vehículos"
      description="Cargá el primero con Nuevo vehículo: hace falta el dueño y una foto."
    />
  );
}
