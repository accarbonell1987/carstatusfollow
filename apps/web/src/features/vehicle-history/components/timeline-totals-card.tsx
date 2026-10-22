import { Card, CardContent, CardHeader, CardTitle } from '@core/ui';

import type { VehicleTimeline } from '../vehicle-history.types';

import { formatMoney } from '@/shared';

const dateFormat = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium' });

interface TimelineTotalsCardProps {
  totals: VehicleTimeline['totals'];
  currency: string;
}

/** What the vehicle cost the customer and how often it came, counting finished work. */
export function TimelineTotalsCard({ totals, currency }: TimelineTotalsCardProps) {
  const facts = [
    { label: 'Visitas terminadas', value: String(totals.visitCount) },
    { label: 'Total gastado', value: formatMoney(totals.spent, currency) },
    { label: 'Mano de obra', value: formatMoney(totals.labor, currency) },
    { label: 'Repuestos', value: formatMoney(totals.parts, currency) },
    {
      label: 'Primera visita',
      value: totals.firstVisitAt ? dateFormat.format(new Date(totals.firstVisitAt)) : '—',
    },
    {
      label: 'Última visita',
      value: totals.lastVisitAt ? dateFormat.format(new Date(totals.lastVisitAt)) : '—',
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Resumen</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt className="text-muted-foreground text-xs">{fact.label}</dt>
              <dd className="font-medium">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
