import { Card, CardContent, CardHeader, CardTitle, cn } from '@core/ui';

import { costsByStage, type RepairJob } from '../repair-jobs.types';

import { formatMoney } from '@/shared';
import { costShadeOf, RepairCostsBar } from '@/shared/components';

interface RepairCostsCardProps {
  job: RepairJob;
  currency: string;
}

/** What the repair has cost so far, by stage, against what was estimated. */
export function RepairCostsCard({ job, currency }: RepairCostsCardProps) {
  const { costs } = job;
  const rows = costsByStage(job).filter(({ spent }) => spent > 0);
  const budgetUsed = costs.estimated > 0 ? Math.round((costs.spent / costs.estimated) * 100) : null;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 pb-3">
        <CardTitle className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
          Costos
        </CardTitle>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="text-2xl font-bold tabular-nums">
            {formatMoney(costs.spent, currency)}
          </span>
          {costs.estimated > 0 ? (
            <span className="text-muted-foreground text-xs">
              de {formatMoney(costs.estimated, currency)} presupuestado
            </span>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <RepairCostsBar amounts={costsByStage(job).map(({ spent }) => spent)} />
        {rows.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Todavía no hay gastos: aparecen cuando las órdenes de las etapas suman ítems.
          </p>
        ) : (
          <ul className="divide-y">
            {costsByStage(job).map(({ stage, spent }, index) =>
              spent > 0 ? (
                <li key={stage.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <span className={cn('size-2.5 shrink-0 rounded-[2px]', costShadeOf(index))} />
                  <span className="min-w-0 flex-1 truncate">{stage.title}</span>
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {costs.spent > 0 ? Math.round((spent / costs.spent) * 100) : 0}%
                  </span>
                  <span className="w-28 text-right font-semibold tabular-nums">
                    {formatMoney(spent, currency)}
                  </span>
                </li>
              ) : null
            )}
          </ul>
        )}
        <dl className="grid grid-cols-2 gap-2">
          {[
            { label: 'Mano de obra', value: formatMoney(costs.labor, currency) },
            { label: 'Repuestos', value: formatMoney(costs.parts, currency) },
          ].map((fact) => (
            <div key={fact.label} className="bg-muted/60 min-w-0 rounded-lg p-3">
              <dt className="text-muted-foreground truncate text-xs">{fact.label}</dt>
              <dd className="truncate text-sm font-semibold tabular-nums">{fact.value}</dd>
            </div>
          ))}
        </dl>
        {budgetUsed !== null ? (
          <p
            className={cn(
              'text-xs font-semibold tracking-wider uppercase',
              budgetUsed > 100 ? 'text-destructive' : 'text-muted-foreground'
            )}
          >
            {budgetUsed > 100
              ? `${String(budgetUsed - 100)}% por encima del presupuesto`
              : `${String(budgetUsed)}% del presupuesto usado`}
          </p>
        ) : null}
        <p className="text-muted-foreground text-xs">
          {job.areCostsVisible
            ? 'El cliente ve lo gastado y el presupuesto en el portal.'
            : 'El cliente no ve los costos en el portal.'}
        </p>
      </CardContent>
    </Card>
  );
}
