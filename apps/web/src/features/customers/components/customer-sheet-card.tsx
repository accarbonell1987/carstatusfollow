'use client';

import { Button, Card, CardContent } from '@core/ui';
import {
  ClipboardListIcon,
  LinkIcon,
  MailIcon,
  MapPinIcon,
  PencilIcon,
  PhoneIcon,
  PlusIcon,
  XIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import {
  describeCustomerGreeting,
  describeCustomerKind,
  describeReach,
  formatCustomerSince,
} from '../customer-list';
import type { Customer } from '../customers.types';

import { CustomerAvatar } from './customer-avatar';

import { formatMoney, orderStatusTones, routes } from '@/shared';
import {
  DictatedTextarea,
  NomenclatorText,
  RowActionsMenu,
  StatusBadge,
  type DataTableRowAction,
  VehicleThumbnail,
  WhatsAppButton,
} from '@/shared/components';
import type { ServiceOrderSummary, Vehicle } from '@/types/entities';

const numberFormat = new Intl.NumberFormat('es-AR');

interface CustomerSheetCardProps {
  customer: Customer;
  vehicles: Vehicle[];
  /** Each vehicle's cover link, by vehicle id. */
  covers: Record<string, string>;
  recentOrders: ServiceOrderSummary[];
  orderCount: number | null;
  isLoading: boolean;
  shopName: string;
  currency: string;
  hasPortal: boolean;
  canWrite: boolean;
  isSavingNotes: boolean;
  onSaveNotes: (notes: string) => void;
  onEdit: () => void;
  onSharePortal: () => void;
  /** Opens the vehicle form already owned by this customer; absent when they cannot write. */
  onAddVehicle?: (() => void) | undefined;
  /** Delete, and whatever else does not fit the bottom row. */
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

function SectionTitle({ children }: { children: string }) {
  return (
    <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
      {children}
    </h3>
  );
}

/** The picked customer in the side panel: how to reach them, their vehicles and orders. */
export function CustomerSheetCard({
  customer,
  vehicles,
  covers,
  recentOrders,
  orderCount,
  isLoading,
  shopName,
  currency,
  hasPortal,
  canWrite,
  isSavingNotes,
  onSaveNotes,
  onEdit,
  onSharePortal,
  onAddVehicle,
  menuActions,
  onClose,
}: CustomerSheetCardProps) {
  const reach = describeReach(customer);
  const [notes, setNotes] = useState(customer.notes ?? '');
  const notesChanged = notes.trim() !== (customer.notes ?? '').trim();

  return (
    <Card className="border-primary/40 gap-0 py-0">
      <CardContent className="flex flex-col gap-4 p-5">
        <div className="flex items-start gap-3">
          <CustomerAvatar name={customer.name} kind={customer.kind} />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 className="text-xl font-bold">{customer.name}</h2>
            <span className="text-muted-foreground text-sm">{describeCustomerKind(customer)}</span>
            <span className="flex flex-wrap gap-1">
              <StatusBadge tone={reach.tone}>{reach.label}</StatusBadge>
              {hasPortal ? (
                <StatusBadge tone="muted">
                  {customer.activity.hasUsedPortal ? 'Usa el portal' : 'Nunca entró al portal'}
                </StatusBadge>
              ) : null}
            </span>
          </div>
          <Button variant="ghost" size="icon-sm" aria-label="Cerrar la ficha" onClick={onClose}>
            <XIcon />
          </Button>
        </div>

        <ul className="flex flex-col gap-2 text-sm">
          <li className="flex flex-wrap items-center gap-2">
            <PhoneIcon className="text-muted-foreground size-4" />
            <span className="min-w-0 flex-1 truncate">{customer.phone ?? 'Sin teléfono'}</span>
            <WhatsAppButton
              phone={customer.phone}
              message={describeCustomerGreeting(customer.name, shopName)}
            />
          </li>
          <li className="flex items-center gap-2">
            <MailIcon className="text-muted-foreground size-4" />
            <span className="truncate">{customer.email ?? 'Sin email'}</span>
          </li>
          <li className="flex items-center gap-2">
            <MapPinIcon className="text-muted-foreground size-4" />
            <span className="truncate">{customer.address ?? 'Sin dirección'}</span>
          </li>
        </ul>

        <div className="grid grid-cols-3 gap-2">
          <Fact label="Cliente desde" value={formatCustomerSince(customer.createdAt)} />
          <Fact label="Visitas" value={orderCount === null ? '—' : String(orderCount)} />
          <Fact label="Vehículos" value={String(customer.vehicleCount)} />
        </div>

        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <SectionTitle>Vehículos</SectionTitle>
            {onAddVehicle ? (
              <Button type="button" variant="ghost" size="sm" onClick={onAddVehicle}>
                <PlusIcon />
                Nuevo vehículo
              </Button>
            ) : null}
          </div>
          {vehicles.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {isLoading ? 'Cargando…' : 'Todavía no tiene vehículos cargados.'}
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {vehicles.map((vehicle) => (
                <li key={vehicle.id} className="flex items-center gap-3 rounded-md border p-2">
                  <VehicleThumbnail url={covers[vehicle.id]} />
                  <Link
                    href={routes.vehicleHistory(vehicle.id)}
                    className="flex min-w-0 flex-1 flex-col hover:underline"
                  >
                    <span className="truncate text-sm font-medium">
                      {vehicle.make} {vehicle.model}
                      {vehicle.year === null ? '' : ` ${String(vehicle.year)}`}
                    </span>
                    <span className="text-muted-foreground truncate text-xs">
                      {vehicle.plate ?? 'Sin patente'} ·{' '}
                      {numberFormat.format(vehicle.currentOdometer)}
                    </span>
                  </Link>
                  {vehicle.activity.openOrder ? (
                    <StatusBadge tone={orderStatusTones[vehicle.activity.openOrder.status]}>
                      En el taller
                    </StatusBadge>
                  ) : null}
                  {canWrite ? (
                    <Button variant="ghost" size="icon-sm" asChild>
                      <Link
                        href={routes.newReceptionFor(vehicle.id)}
                        aria-label={`Nueva recepción · ${vehicle.make} ${vehicle.model}`}
                        title="Nueva recepción"
                      >
                        <PlusIcon />
                      </Link>
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-2">
          <SectionTitle>Últimas órdenes</SectionTitle>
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
                      #{String(order.number)} · {order.vehicle.make} {order.vehicle.model}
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

        <section className="flex flex-col gap-2">
          <SectionTitle>Notas del taller</SectionTitle>
          <DictatedTextarea
            value={notes}
            onChange={setNotes}
            readOnly={!canWrite}
            rows={3}
            placeholder="Escribí o dictá una nota: cuándo llamarlo, cómo paga, qué autoriza."
            aria-label="Notas del taller"
          />
          {canWrite && notesChanged ? (
            <Button
              variant="outline"
              className="self-end"
              disabled={isSavingNotes}
              onClick={() => {
                onSaveNotes(notes);
              }}
            >
              Guardar nota
            </Button>
          ) : null}
        </section>

        <div className="flex flex-wrap items-center gap-2 border-t pt-4">
          {hasPortal && canWrite ? (
            <Button variant="outline" onClick={onSharePortal}>
              <LinkIcon />
              Link del portal
            </Button>
          ) : null}
          <Button variant="outline" asChild>
            <Link href={routes.customerHistory(customer.id)}>
              <ClipboardListIcon />
              Todas las órdenes
            </Link>
          </Button>
          {canWrite ? (
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Editar"
              title="Editar"
              onClick={onEdit}
            >
              <PencilIcon />
            </Button>
          ) : null}
          {menuActions.length > 0 ? (
            <RowActionsMenu actions={menuActions} rowLabel={customer.name} />
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
