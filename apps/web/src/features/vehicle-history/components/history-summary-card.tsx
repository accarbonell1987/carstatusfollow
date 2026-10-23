import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@core/ui';

import type { VisitSummary } from '../history-tree';
import type { TimelineKind } from '../vehicle-history.types';

import { formatMoney } from '@/shared';
import { RepairCostsBar } from '@/shared/components';

const numberFormat = new Intl.NumberFormat('es-AR');

const summaryTitles: Record<TimelineKind, string> = {
  all: 'Todo el historial',
  orders: 'Solo las órdenes',
  repairs: 'Solo las reparaciones',
};

interface HistorySummaryCardProps {
  kind: TimelineKind;
  summary: VisitSummary;
  currency: string;
}

/** What the visits shown add up to; it follows the filters. */
export function HistorySummaryCard({ kind, summary, currency }: HistorySummaryCardProps) {
  const facts = [
    { label: 'Visitas', value: String(summary.visitCount) },
    { label: 'Gasto total', value: formatMoney(summary.spent, currency) },
    {
      label: 'Cada',
      value: summary.everyKm === null ? '—' : `${numberFormat.format(summary.everyKm)} km`,
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{summaryTitles[kind]}</CardTitle>
        <CardDescription>
          Sin nada elegido, el panel resume todo lo filtrado. Tocá una visita para ver su detalle.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="grid grid-cols-3 gap-3">
          {facts.map((fact) => (
            <div key={fact.label} className="bg-muted/50 rounded-md p-3">
              <dt className="text-muted-foreground text-xs">{fact.label}</dt>
              <dd className="font-semibold">{fact.value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-2 text-sm">
          <RepairCostsBar amounts={[summary.labor, summary.parts]} />
          <div className="flex flex-wrap justify-between gap-x-4">
            <span>
              <span className="text-muted-foreground">Mano de obra </span>
              {formatMoney(summary.labor, currency)}
            </span>
            <span>
              <span className="text-muted-foreground">Repuestos </span>
              {formatMoney(summary.parts, currency)}
            </span>
          </div>
          <p className="text-muted-foreground text-xs">
            Cuentan solo órdenes terminadas o entregadas.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
