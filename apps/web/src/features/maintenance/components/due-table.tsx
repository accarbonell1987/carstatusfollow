import { PhoneIcon } from 'lucide-react';

import {
  describeDue,
  describeDueForCustomer,
  describeDueVehicle,
  formatCalendarDate,
  type MaintenanceDue,
} from '../maintenance.types';

import { DueActionsMenu } from './due-actions-menu';
import { DueStatusBadge } from './due-status-badge';

import { routes, usageUnitShortLabels } from '@/shared';
import { DataTable, EmptyState, WhatsAppButton, type DataTableColumn } from '@/shared/components';

const numberFormat = new Intl.NumberFormat('es-AR');
const dateFormat = new Intl.DateTimeFormat('es-AR');

interface DueTableProps {
  items: MaintenanceDue[];
  /** Signs the WhatsApp message. */
  shopName: string;
  today: string;
  isLoading: boolean;
  emptyMessage: string;
  busyId: string | null;
  canFollowUp: boolean;
  onSnooze: (due: MaintenanceDue, until: string) => void;
  onPickDate: (due: MaintenanceDue) => void;
  onWake: (due: MaintenanceDue) => void;
  onDismiss: (due: MaintenanceDue) => void;
}

export function DueTable({
  items,
  shopName,
  today,
  isLoading,
  emptyMessage,
  busyId,
  canFollowUp,
  onSnooze,
  onPickDate,
  onWake,
  onDismiss,
}: DueTableProps) {
  const columns: DataTableColumn<MaintenanceDue>[] = [
    {
      key: 'status',
      header: 'Estado',
      width: 'w-28',
      mobile: 'aside',
      render: (due) => <DueStatusBadge status={due.status} />,
    },
    {
      key: 'vehicle',
      header: 'Vehículo',
      mobile: 'title',
      render: (due) => <span className="font-medium">{describeDueVehicle(due.vehicle)}</span>,
    },
    {
      key: 'customer',
      header: 'Cliente',
      mobile: 'footer',
      render: (due) => (
        <div className="flex flex-col">
          <span>{due.customer.name}</span>
          {due.customer.phone ? (
            <a
              href={`tel:${due.customer.phone}`}
              className="text-primary flex items-center gap-1 text-xs underline-offset-4 hover:underline"
            >
              <PhoneIcon className="h-3 w-3" />
              {due.customer.phone}
            </a>
          ) : (
            <span className="text-muted-foreground text-xs">Sin teléfono</span>
          )}
          {due.customer.notifyOptIn ? (
            <div className="mt-1">
              <WhatsAppButton
                phone={due.customer.phone}
                message={describeDueForCustomer(
                  due,
                  shopName,
                  usageUnitShortLabels[due.vehicle.usageUnit]
                )}
                label="WhatsApp"
              />
            </div>
          ) : (
            <span className="text-muted-foreground text-xs">No quiere recibir avisos</span>
          )}
        </div>
      ),
    },
    {
      key: 'service',
      header: 'Service',
      mobile: 'detail',
      render: (due) => (
        <div className="flex flex-col">
          <span>{due.serviceType.name}</span>
          <span className="text-muted-foreground text-xs">
            Último:{' '}
            {due.lastDoneAt === null ? 'no se sabe' : dateFormat.format(new Date(due.lastDoneAt))}
            {due.lastDoneOdometer === null
              ? ''
              : ` · ${numberFormat.format(due.lastDoneOdometer)} ${usageUnitShortLabels[due.vehicle.usageUnit]}`}
          </span>
        </div>
      ),
    },
    {
      key: 'when',
      header: 'Cuándo',
      mobile: 'detail',
      render: (due) => (
        <div className="flex flex-col">
          <span>{describeDue(due, usageUnitShortLabels[due.vehicle.usageUnit])}</span>
          {due.snoozedUntil ? (
            <span className="text-muted-foreground text-xs">
              Pospuesto hasta el {formatCalendarDate(due.snoozedUntil)}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      width: 'w-12',
      mobile: 'aside',
      align: 'right',
      render: (due) => (
        <DueActionsMenu
          due={due}
          today={today}
          isBusy={busyId === due.id}
          canFollowUp={canFollowUp}
          onSnooze={(until) => {
            onSnooze(due, until);
          }}
          onPickDate={() => {
            onPickDate(due);
          }}
          onWake={() => {
            onWake(due);
          }}
          onDismiss={() => {
            onDismiss(due);
          }}
        />
      ),
    },
  ];

  return (
    <DataTable
      items={items}
      columns={columns}
      getRowKey={(due) => due.id}
      getRowLabel={(due) => describeDueVehicle(due.vehicle)}
      getRowHref={(due) => routes.vehicle(due.vehicle.id)}
      loading={isLoading}
      empty={<EmptyState illustration="all-done" title={emptyMessage} />}
    />
  );
}
