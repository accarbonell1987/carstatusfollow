import { Button, Card, CardContent } from '@core/ui';
import {
  ClipboardListIcon,
  ExternalLinkIcon,
  HistoryIcon,
  PencilIcon,
  PlusIcon,
  UserIcon,
  XIcon,
} from 'lucide-react';
import Link from 'next/link';

import { describeOwnerGreeting, describeTimeAgo, describeVehicleName } from '../vehicle-list';
import { usageUnitShortLabels, vehicleTypeLabels } from '../vehicles.constants';
import type { Vehicle } from '../vehicles.types';

import {
  dueStatusTones,
  formatCalendarDate,
  formatMoney,
  orderStatusTones,
  routes,
} from '@/shared';
import {
  InitialsAvatar,
  NomenclatorText,
  RowActionsMenu,
  StatusBadge,
  type DataTableRowAction,
  VehicleThumbnail,
  WhatsAppButton,
} from '@/shared/components';
import type { MaintenanceDue, Photo, ServiceOrderSummary } from '@/types/entities';

const numberFormat = new Intl.NumberFormat('es-AR');

/** Photos shown on the card; the vehicle's page has all of them. */
const PHOTOS_SHOWN = 4;

interface VehicleSheetCardProps {
  vehicle: Vehicle;
  photos: Photo[];
  recentOrders: ServiceOrderSummary[];
  nextService: MaintenanceDue | null;
  isLoading: boolean;
  shopName: string;
  currency: string;
  now: Date;
  canStartReception: boolean;
  onEdit?: (() => void) | undefined;
  /** QR sticker, PDF, delete. */
  menuActions: DataTableRowAction[];
  onClose: () => void;
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-muted flex min-w-0 flex-col gap-0.5 rounded-md px-3 py-2">
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className="truncate text-sm font-semibold">{value}</span>
    </div>
  );
}

function describeNextService(due: MaintenanceDue): string {
  const unit = usageUnitShortLabels[due.vehicle.usageUnit];
  const targets = [
    due.dueOdometer === null ? null : `a los ${numberFormat.format(due.dueOdometer)} ${unit}`,
    due.dueDate === null ? null : `el ${formatCalendarDate(due.dueDate)}`,
  ].filter((target) => target !== null);
  const when = targets.length === 0 ? '' : ` · ${targets.join(' o ')}`;
  return `${due.serviceType.name}${when}`;
}

/** The picked vehicle in the side panel: photos, owner, where it stands and what to do next. */
export function VehicleSheetCard({
  vehicle,
  photos,
  recentOrders,
  nextService,
  isLoading,
  shopName,
  currency,
  now,
  canStartReception,
  onEdit,
  menuActions,
  onClose,
}: VehicleSheetCardProps) {
  const name = describeVehicleName(vehicle);
  const { openOrder, lastVisitAt } = vehicle.activity;
  const unit = usageUnitShortLabels[vehicle.usageUnit];

  return (
    <Card className="border-primary/40 gap-0 overflow-hidden py-0">
      <div className="bg-muted grid grid-cols-4 gap-1 p-1">
        {photos.length === 0 ? (
          <VehicleThumbnail url={null} size="fill" className="col-span-4 aspect-[16/7]" />
        ) : (
          photos.slice(0, PHOTOS_SHOWN).map((photo, index) => (
            <Link
              key={photo.id}
              href={routes.vehicle(vehicle.id)}
              className={index === 0 ? 'col-span-4' : undefined}
              aria-label={index === 0 ? `Fotos de ${name}` : undefined}
              tabIndex={index === 0 ? undefined : -1}
            >
              <VehicleThumbnail
                url={photo.thumbnailUrl ?? photo.url}
                size="fill"
                className={index === 0 ? 'aspect-[16/7]' : 'aspect-[4/3]'}
              />
            </Link>
          ))
        )}
      </div>
      <CardContent className="flex flex-col gap-4 p-5">
        <div className="flex items-start gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 className="text-xl font-bold">{name}</h2>
            <span className="text-muted-foreground text-sm">
              {vehicle.plate ? <span className="font-mono">{vehicle.plate}</span> : 'Sin patente'}
              {' · '}
              {vehicleTypeLabels[vehicle.type]}
            </span>
          </div>
          <Button variant="ghost" size="icon-sm" aria-label="Cerrar la ficha" onClick={onClose}>
            <XIcon />
          </Button>
        </div>

        <div className="flex flex-col gap-3 rounded-md border p-3">
          <div className="flex min-w-0 items-center gap-3">
            <InitialsAvatar name={vehicle.customer.name} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-medium">{vehicle.customer.name}</span>
              <span className="text-muted-foreground truncate text-xs">
                {vehicle.customer.phone ?? 'Sin teléfono'}
              </span>
            </span>
          </div>
          {/* Their own row: next to a long name the buttons would cut it or ride over it. */}
          <div className="flex flex-wrap gap-2">
            <WhatsAppButton
              phone={vehicle.customer.phone}
              message={describeOwnerGreeting(vehicle, shopName)}
            />
            <Button variant="outline" size="sm" asChild>
              <Link href={routes.customerHistory(vehicle.customer.id)}>
                <UserIcon />
                Sus órdenes
              </Link>
            </Button>
          </div>
        </div>

        {openOrder ? (
          <Link
            href={routes.serviceOrder(openOrder.id)}
            className="bg-primary/10 hover:bg-primary/15 flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors"
          >
            <ClipboardListIcon className="text-primary size-4" />
            <span className="flex-1">
              En el taller con la orden <strong>#{String(openOrder.number)}</strong>
            </span>
            <StatusBadge tone={orderStatusTones[openOrder.status]}>
              <NomenclatorText group="ORD" code={openOrder.status} />
            </StatusBadge>
          </Link>
        ) : null}

        <div className="grid grid-cols-2 gap-2">
          <Fact label="Uso" value={`${numberFormat.format(vehicle.currentOdometer)} ${unit}`} />
          <Fact
            label="Última visita"
            value={lastVisitAt ? describeTimeAgo(lastVisitAt, now) : 'Nunca'}
          />
          <Fact label="Color" value={vehicle.color ?? 'Sin cargar'} />
          <Fact label="VIN" value={vehicle.vin ?? 'Sin cargar'} />
        </div>

        {nextService ? (
          <section className="flex flex-col gap-2">
            <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
              Próximo service
            </h3>
            <div className="flex items-center gap-2 text-sm">
              <span className="min-w-0 flex-1">{describeNextService(nextService)}</span>
              <StatusBadge tone={dueStatusTones[nextService.status]}>
                <NomenclatorText group="VEN" code={nextService.status} />
              </StatusBadge>
            </div>
          </section>
        ) : null}

        <section className="flex flex-col gap-2">
          <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
            Últimas visitas
          </h3>
          {recentOrders.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {isLoading ? 'Cargando…' : 'Todavía no vino al taller.'}
            </p>
          ) : (
            <ul className="flex flex-col gap-1.5 text-sm">
              {recentOrders.map((order) => (
                <li key={order.id}>
                  <Link
                    href={routes.serviceOrder(order.id)}
                    className="hover:bg-muted/50 grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 rounded px-1 py-0.5"
                  >
                    <span className="truncate">
                      #{String(order.number)} · {order.complaint ?? 'Sin pedido anotado'}
                    </span>
                    <StatusBadge tone={orderStatusTones[order.status]}>
                      <NomenclatorText group="ORD" code={order.status} />
                    </StatusBadge>
                    <span className="text-muted-foreground tabular-nums">
                      {formatMoney(order.total, currency)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* The next step on its own line, the rest of the actions in one row under it. */}
        <div className="grid gap-2 border-t pt-4">
          {canStartReception ? (
            <Button asChild>
              <Link href={routes.newReceptionFor(vehicle.id)}>
                <PlusIcon />
                Nueva recepción
              </Link>
            </Button>
          ) : null}
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild className="flex-1">
              <Link href={routes.vehicleHistory(vehicle.id)}>
                <HistoryIcon />
                Historial
              </Link>
            </Button>
            <Button variant="outline" size="icon" asChild>
              <Link
                href={routes.vehicle(vehicle.id)}
                aria-label="Ficha completa"
                title="Ficha completa"
              >
                <ExternalLinkIcon />
              </Link>
            </Button>
            {onEdit ? (
              <Button
                variant="outline"
                size="icon"
                aria-label="Editar"
                title="Editar"
                onClick={onEdit}
              >
                <PencilIcon />
              </Button>
            ) : null}
            <RowActionsMenu actions={menuActions} rowLabel={vehicle.plate ?? name} isOutlined />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
