import { Badge, Card, CardContent, CardHeader, CardTitle } from '@core/ui';
import { ClipboardListIcon, HammerIcon } from 'lucide-react';
import Link from 'next/link';

import { hasIntakeDetails, type TimelineEvent } from '../vehicle-history.types';

import {
  formatMoney,
  fuelLevelLabels,
  orderStatusLabels,
  orderStatusTones,
  repairStatusLabels,
  repairStatusTones,
  routes,
  warningLightLabels,
} from '@/shared';
import { StatusBadge } from '@/shared/components';
import type { ServiceOrderIntake, TimelineOrder, RepairJob } from '@/types/entities';

const dateFormat = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium' });
const numberFormat = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });

interface TimelineEventCardProps {
  event: TimelineEvent;
  currency: string;
}

/** One visit or one long repair, as the timeline lists them. */
export function TimelineEventCard({ event, currency }: TimelineEventCardProps) {
  return event.kind === 'order' ? (
    <OrderEvent order={event.order} currency={currency} />
  ) : (
    <RepairEvent repair={event.repair} currency={currency} />
  );
}

function OrderEvent({ order, currency }: { order: TimelineOrder; currency: string }) {
  const facts = [
    dateFormat.format(new Date(order.openedAt)),
    order.odometerIn === null ? null : `${numberFormat.format(order.odometerIn)} km`,
  ].filter((fact): fact is string => fact !== null);

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <ClipboardListIcon className="text-muted-foreground size-4" />
          <Link href={routes.serviceOrder(order.id)} className="hover:underline">
            Orden #{order.number}
          </Link>
          <StatusBadge tone={orderStatusTones[order.status]}>
            {orderStatusLabels[order.status]}
          </StatusBadge>
        </CardTitle>
        <span className="text-muted-foreground text-sm">{facts.join(' · ')}</span>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {order.complaint ? (
          <p>
            <span className="text-muted-foreground">Qué pidió: </span>
            {order.complaint}
          </p>
        ) : null}
        {order.diagnosis ? (
          <p>
            <span className="text-muted-foreground">Diagnóstico: </span>
            {order.diagnosis}
          </p>
        ) : null}
        {hasIntakeDetails(order.intake) ? <IntakeSummary intake={order.intake} /> : null}
        {order.items.length > 0 ? (
          <ul className="flex flex-col gap-1">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-4">
                <span>
                  {item.quantity === 1 ? '' : `${numberFormat.format(item.quantity)} × `}
                  {item.description}
                </span>
                <span className="text-muted-foreground shrink-0">
                  {formatMoney(item.lineTotal, currency)}
                </span>
              </li>
            ))}
            <li className="flex justify-between gap-4 font-medium">
              <span>Total</span>
              <span>{formatMoney(order.total, currency)}</span>
            </li>
          </ul>
        ) : null}
      </CardContent>
    </Card>
  );
}

/** The reception record in a few lines: fuel and lights as tags, then the notes. */
function IntakeSummary({ intake }: { intake: ServiceOrderIntake }) {
  const notes = [
    { label: 'Daños previos', text: intake.priorDamage },
    { label: 'Dejó', text: intake.belongings },
    { label: 'Observaciones', text: intake.observations },
  ];
  return (
    <div className="bg-muted/50 flex flex-col gap-2 rounded-md p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-muted-foreground">Recepción:</span>
        {intake.fuelLevel ? (
          <Badge variant="outline">Combustible {fuelLevelLabels[intake.fuelLevel]}</Badge>
        ) : null}
        {intake.warningLights.map((light) => (
          <Badge key={light} variant="outline">
            Testigo {warningLightLabels[light]}
          </Badge>
        ))}
      </div>
      {notes.map((note) =>
        note.text ? (
          <p key={note.label}>
            <span className="text-muted-foreground">{note.label}: </span>
            {note.text}
          </p>
        ) : null
      )}
    </div>
  );
}

function RepairEvent({ repair, currency }: { repair: RepairJob; currency: string }) {
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <HammerIcon className="text-muted-foreground size-4" />
          <Link href={routes.repairJob(repair.id)} className="hover:underline">
            {repair.title}
          </Link>
          <StatusBadge tone={repairStatusTones[repair.status]}>
            {repairStatusLabels[repair.status]}
          </StatusBadge>
        </CardTitle>
        <span className="text-muted-foreground text-sm">
          Desde el {dateFormat.format(new Date(repair.startedAt))}
        </span>
      </CardHeader>
      <CardContent className="flex flex-wrap justify-between gap-2 text-sm">
        <span>
          {repair.progress.done} de {repair.progress.total} etapas
        </span>
        <span className="text-muted-foreground">
          Gastado {formatMoney(repair.costs.spent, currency)}
        </span>
      </CardContent>
    </Card>
  );
}
