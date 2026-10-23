import { Card, CardContent, CardHeader, CardTitle } from '@core/ui';

import type { ReceptionSummaryRow } from '../reception';

interface ReceptionSummaryCardProps {
  rows: readonly ReceptionSummaryRow[];
}

/** One line per box, so what is still missing shows before the order opens. */
export function ReceptionSummaryCard({ rows }: ReceptionSummaryCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Resumen de la recepción
        </CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="flex flex-col gap-1.5 text-sm">
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className="truncate text-right font-medium">{row.value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
