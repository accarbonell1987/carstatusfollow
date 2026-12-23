import { Button } from '@core/ui';
import { CalendarCheckIcon, CalendarXIcon, PhoneIcon, XIcon } from 'lucide-react';
import Link from 'next/link';

import {
  describeAppointmentVehicle,
  describeConfirmationForCustomer,
  describePreferred,
  describeScheduled,
  type Appointment,
} from '../appointments.types';

import { AppointmentStatusBadge } from './appointment-status-badge';

import { routes } from '@/shared';
import { DataTable, EmptyState, WhatsAppButton, type DataTableColumn } from '@/shared/components';

interface AppointmentsTableProps {
  items: Appointment[];
  /** Signs the WhatsApp message. */
  shopName: string;
  isLoading: boolean;
  emptyMessage: string;
  /** The tab on screen, named when a search finds nothing in it. */
  viewLabel: string;
  /** What the list was searched by; empty without a search. */
  search: string;
  onClearSearch: () => void;
  canAnswer: boolean;
  onConfirm: (appointment: Appointment) => void;
  onDecline: (appointment: Appointment) => void;
}

export function AppointmentsTable({
  items,
  shopName,
  isLoading,
  emptyMessage,
  viewLabel,
  search,
  onClearSearch,
  canAnswer,
  onConfirm,
  onDecline,
}: AppointmentsTableProps) {
  const columns: DataTableColumn<Appointment>[] = [
    {
      key: 'status',
      header: 'Estado',
      width: 'w-32',
      mobile: 'aside',
      render: (appointment) => <AppointmentStatusBadge status={appointment.status} />,
    },
    {
      key: 'when',
      header: 'Cuándo',
      mobile: 'title',
      render: (appointment) => (
        <div className="flex flex-col">
          <span className="font-medium">
            {appointment.scheduledAt
              ? describeScheduled(appointment.scheduledAt)
              : describePreferred(appointment)}
          </span>
          <span className="text-muted-foreground text-xs">
            {appointment.scheduledAt
              ? `Pidió: ${describePreferred(appointment)}`
              : 'Lo que pidió el cliente'}
          </span>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Cliente',
      mobile: 'detail',
      render: (appointment) => (
        <div className="flex flex-col">
          <span>{appointment.customer.name}</span>
          {appointment.customer.phone ? (
            <a
              href={`tel:${appointment.customer.phone}`}
              className="text-primary flex items-center gap-1 text-xs underline-offset-4 hover:underline"
            >
              <PhoneIcon className="h-3 w-3" />
              {appointment.customer.phone}
            </a>
          ) : null}
          {appointment.customer.email ? null : (
            <span className="text-muted-foreground text-xs">Sin email: avisale vos</span>
          )}
        </div>
      ),
    },
    {
      key: 'vehicle',
      header: 'Vehículo',
      mobile: 'detail',
      render: (appointment) => (
        <Link
          href={routes.vehicleHistory(appointment.vehicle.id)}
          className="font-medium underline-offset-4 hover:underline"
        >
          {describeAppointmentVehicle(appointment.vehicle)}
        </Link>
      ),
    },
    {
      key: 'reason',
      header: 'Motivo',
      mobile: 'detail',
      render: (appointment) => (
        <div className="flex max-w-xs flex-col">
          {appointment.serviceType ? <span>{appointment.serviceType.name}</span> : null}
          {appointment.reason ? (
            <span className="text-muted-foreground text-sm">{appointment.reason}</span>
          ) : null}
          {appointment.shopMessage ? (
            <span className="text-muted-foreground text-xs">
              Respuesta: {appointment.shopMessage}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      mobile: 'footer',
      render: (appointment) => {
        const isOpen = appointment.status === 'requested' || appointment.status === 'confirmed';
        if (!canAnswer || !isOpen) {
          return null;
        }
        const isConfirmed = appointment.status === 'confirmed';
        return (
          <div className="flex flex-wrap justify-end gap-2">
            {isConfirmed ? (
              <WhatsAppButton
                phone={appointment.customer.phone}
                message={describeConfirmationForCustomer(appointment, shopName)}
                label="WhatsApp"
              />
            ) : null}
            <Button
              variant="outline"
              onClick={() => {
                onDecline(appointment);
              }}
            >
              <CalendarXIcon />
              {isConfirmed ? 'Cancelar' : 'Rechazar'}
            </Button>
            <Button
              variant={isConfirmed ? 'outline' : 'default'}
              onClick={() => {
                onConfirm(appointment);
              }}
            >
              <CalendarCheckIcon />
              {isConfirmed ? 'Cambiar hora' : 'Confirmar'}
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <DataTable
      items={items}
      columns={columns}
      getRowKey={(appointment) => appointment.id}
      loading={isLoading}
      empty={
        search === '' ? (
          <EmptyState illustration="calendar" title={emptyMessage} />
        ) : (
          <EmptyState
            illustration="search"
            title={`No hay turnos para “${search}” en ${viewLabel}`}
            description="Probá con otro dato o mirá en las otras pestañas."
            action={
              <Button variant="outline" onClick={onClearSearch}>
                <XIcon />
                Limpiar búsqueda
              </Button>
            }
          />
        )
      }
    />
  );
}
