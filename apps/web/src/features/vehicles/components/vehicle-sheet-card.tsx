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

import { describePlanNext, summarizePlan } from '../maintenance-plan';
import { describeOwnerGreeting, describeTimeAgo, describeVehicleName } from '../vehicle-list';
import { SHEET_PLAN_ROWS, usageUnitShortLabels, vehicleTypeLabels } from '../vehicles.constants';
import type { Vehicle } from '../vehicles.types';

import { dueStatusTones, formatMoney, orderStatusTones, routes } from '@/shared';
import {
  InitialsAvatar,
  NomenclatorText,
  RowActionsMenu,
  StatusBadge,
  type DataTableRowAction,
  VehicleThumbnail,
  WhatsAppButton,
} from '@/shared/components';
import type { Photo, ServiceOrderSummary, VehiclePlan } from '@/types/entities';

const numberFormat = new Intl.NumberFormat('es-AR');

/** Photos shown on the card; the vehicle's page has all of them. */
const PHOTOS_SHOWN = 4;

interface VehicleSheetCardProps {
  vehicle: Vehicle;
  photos: Photo[];
  recentOrders: ServiceOrderSummary[];
  /** null without maintenance in the plan: the section is left out. */
  maintenancePlan: VehiclePlan | null;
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

/** The picked vehicle in the side panel: photos, owner, where it stands and what to do next. */
export function VehicleSheetCard({
  vehicle,
  photos,
  recentOrders,
  maintenancePlan,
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

        {maintenancePlan ? (
          <PlanSection vehicleId={vehicle.id} plan={maintenancePlan} distanceUnit={unit} />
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

interface PlanSectionProps {
  vehicleId: string;
  plan: VehiclePlan;
  distanceUnit: string;
}

/** The most urgent services of the plan; the vehicle's page has the whole plan and edits it. */
function PlanSection({ vehicleId, plan, distanceUnit }: PlanSectionProps) {
  const { rows, withoutData } = summarizePlan(plan, SHEET_PLAN_ROWS);
  const hidden = plan.items.length - rows.length - withoutData;

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
          Plan de mantenimiento
        </h3>
        <Link href={routes.vehicle(vehicleId)} className="text-primary text-xs hover:underline">
          Ver plan
        </Link>
      </div>
      {rows.length > 0 ? (
        <ul className="flex flex-col gap-1.5 text-sm">
          {rows.map((row) => (
            <li
              key={row.serviceType.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-1"
            >
              <span className="flex min-w-0 flex-col">
                <span className="truncate">{row.serviceType.name}</span>
                <span className="text-muted-foreground truncate text-xs">
                  {describePlanNext(row.due, distanceUnit)}
                </span>
              </span>
              <StatusBadge tone={dueStatusTones[row.due.status]}>
                <NomenclatorText group="VEN" code={row.due.status} />
              </StatusBadge>
            </li>
          ))}
        </ul>
      ) : null}
      {plan.items.length === 0 ? (
        <span className="text-muted-foreground text-xs">
          Sin services en el plan ·{' '}
          <Link href={routes.vehicle(vehicleId)} className="text-primary hover:underline">
            Agregar service
          </Link>
        </span>
      ) : hidden > 0 || withoutData > 0 ? (
        <span className="text-muted-foreground text-xs">
          {[
            hidden > 0 ? `${String(hidden)} más` : null,
            withoutData > 0 ? `${String(withoutData)} sin la última vez` : null,
          ]
            .filter((part) => part !== null)
            .join(' · ')}
        </span>
      ) : null}
    </section>
  );
}
