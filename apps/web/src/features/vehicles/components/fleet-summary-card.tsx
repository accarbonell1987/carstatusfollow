import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@core/ui';
import { PhoneCallIcon } from 'lucide-react';
import Link from 'next/link';

import type { FleetSummary } from '../hooks';

import { dueStatusTones, routes } from '@/shared';
import { InitialsAvatar, NomenclatorText, StatusBadge } from '@/shared/components';

interface FleetSummaryCardProps {
  summary: FleetSummary;
  /** Without maintenance in the plan there are no reminders to count or call about. */
  hasMaintenance: boolean;
}

function Count({ label, value, tone }: { label: string; value: number | null; tone: string }) {
  return (
    <div className={`flex flex-col gap-0.5 rounded-md px-3 py-2 ${tone}`}>
      <span className="text-xs">{label}</span>
      <span className="text-xl font-bold tabular-nums">{value ?? '—'}</span>
    </div>
  );
}

/** With no vehicle picked, the panel sums up the shop's vehicles and who to call. */
export function FleetSummaryCard({ summary, hasMaintenance }: FleetSummaryCardProps) {
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Los vehículos del taller</CardTitle>
          <CardDescription>Tocá uno de la lista para ver su ficha acá.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-3 gap-2">
          <Count label="Vehículos" value={summary.total} tone="bg-muted" />
          <Count label="En el taller" value={summary.inShop} tone="bg-primary/10 text-primary" />
          {hasMaintenance ? (
            <Count
              label="Service por vencer"
              value={summary.serviceDue}
              tone="bg-warning/15 text-warning"
            />
          ) : null}
        </CardContent>
      </Card>
      {hasMaintenance ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PhoneCallIcon className="text-muted-foreground size-4" />
              Necesitan un llamado
            </CardTitle>
            <CardDescription>El próximo service ya venció o está cerca.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {summary.callList.length === 0 ? (
              <p className="text-muted-foreground text-sm">Nadie por ahora.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {summary.callList.map((due) => (
                  <li key={due.id} className="flex items-center gap-3 text-sm">
                    <InitialsAvatar name={due.customer.name} size="sm" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-medium">
                        {due.vehicle.make} {due.vehicle.model}
                        {due.vehicle.plate ? ` · ${due.vehicle.plate}` : ''}
                      </span>
                      <span className="text-muted-foreground truncate text-xs">
                        {due.customer.name} · {due.serviceType.name}
                      </span>
                    </span>
                    <StatusBadge tone={dueStatusTones[due.status]}>
                      <NomenclatorText group="VEN" code={due.status} />
                    </StatusBadge>
                  </li>
                ))}
              </ul>
            )}
            <Button variant="outline" size="sm" asChild className="self-start">
              <Link href={routes.maintenance}>
                <PhoneCallIcon />
                Ver la lista de llamados
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
