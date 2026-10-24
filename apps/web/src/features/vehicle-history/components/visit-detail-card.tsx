import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@core/ui';
import { ExternalLinkIcon, XIcon } from 'lucide-react';
import Link from 'next/link';

import { describeVisitTitle, type HistoryVisit } from '../history-tree';
import { hasIntakeDetails } from '../vehicle-history.types';

import { visitChildren } from './visit-tree';

import {
  formatMoney,
  fuelLevelLabels,
  orderStatusTones,
  repairStatusTones,
  routes,
  warningLightLabels,
} from '@/shared';
import { NomenclatorText, StatusBadge } from '@/shared/components';
import type { ServiceOrderIntake } from '@/types/entities';

const dateFormat = new Intl.DateTimeFormat('es-AR', { dateStyle: 'long' });
const numberFormat = new Intl.NumberFormat('es-AR');

interface VisitDetailCardProps {
  visit: HistoryVisit;
  currency: string;
  /** Back to the summary of everything filtered. */
  onClose: () => void;
}

/** One visit in full: its items or stages, what it cost and how the vehicle came in. */
export function VisitDetailCard({ visit, currency, onClose }: VisitDetailCardProps) {
  const children = visitChildren(visit, currency);
  const total =
    visit.kind === 'order'
      ? formatMoney(visit.order.total, currency)
      : `${formatMoney(visit.repair.costs.spent, currency)} de ${formatMoney(visit.repair.costs.estimated, currency)} est.`;
  const facts = [
    dateFormat.format(new Date(visit.at)),
    visit.km === null ? null : `${numberFormat.format(visit.km)} km`,
  ].filter(Boolean);

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
        <div className="flex min-w-0 flex-col gap-2">
          <div>
            {visit.kind === 'repair' ? (
              <StatusBadge tone={repairStatusTones[visit.repair.status]}>
                <NomenclatorText group="RPR" code={visit.repair.status} />
              </StatusBadge>
            ) : (
              <StatusBadge tone={orderStatusTones[visit.order.status]}>
                <NomenclatorText group="ORD" code={visit.order.status} />
              </StatusBadge>
            )}
          </div>
          <CardTitle className="text-lg">{describeVisitTitle(visit)}</CardTitle>
          <p className="text-muted-foreground text-sm">{facts.join(' · ')}</p>
        </div>
        <Button variant="ghost" size="icon-sm" aria-label="Volver al resumen" onClick={onClose}>
          <XIcon />
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-5 text-sm">
        {visit.kind === 'order' && visit.order.diagnosis ? (
          <p>
            <span className="text-muted-foreground">Diagnóstico: </span>
            {visit.order.diagnosis}
          </p>
        ) : null}
        <section className="flex flex-col gap-2">
          <h4 className="font-medium">
            {visit.kind === 'repair' ? 'Etapas' : 'Trabajos y repuestos'}
          </h4>
          {children.length === 0 ? (
            <p className="text-muted-foreground">Todavía no tiene nada cargado.</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {children.map((child) => (
                <li key={child.key} className="flex justify-between gap-4">
                  <span className="min-w-0">
                    {child.name}
                    {child.meta ? (
                      <span className="text-muted-foreground"> · {child.meta}</span>
                    ) : null}
                  </span>
                  <span className="text-muted-foreground shrink-0">{child.amount}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="flex justify-between gap-4 border-t pt-2 font-medium">
            <span>Total</span>
            <span>{total}</span>
          </p>
        </section>
        {visit.kind === 'order' && hasIntakeDetails(visit.order.intake) ? (
          <IntakeSummary intake={visit.order.intake} />
        ) : null}
        <Button asChild className="self-end">
          <Link
            href={
              visit.kind === 'repair'
                ? routes.repairJob(visit.repair.id)
                : routes.serviceOrder(visit.order.id)
            }
          >
            <ExternalLinkIcon />
            {visit.kind === 'repair' ? 'Abrir reparación' : 'Abrir orden'}
          </Link>
        </Button>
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
    <section className="flex flex-col gap-2">
      <h4 className="font-medium">Recepción</h4>
      <div className="bg-muted/50 flex flex-col gap-2 rounded-md p-3">
        <div className="flex flex-wrap items-center gap-2">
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
    </section>
  );
}
