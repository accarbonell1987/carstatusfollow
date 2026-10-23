import type { PortalKmRuler } from '../portal-history';
import { formatOdometer } from '../portal.types';

import type { UsageUnit } from '@/types/entities';

interface PortalKmRulerViewProps {
  ruler: PortalKmRuler;
  usageUnit: UsageUnit;
  /** Opens the visit behind a mark. */
  onSelect: (key: string) => void;
}

/**
 * The visits laid along the odometer, like the shop's history: a dot per visit, today's
 * reading in the theme color and the next service by km dashed at the end.
 */
export function PortalKmRulerView({ ruler, usageUnit, onSelect }: PortalKmRulerViewProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="relative mx-2 h-7" role="group" aria-label="Visitas por kilometraje">
        <div className="bg-muted absolute inset-x-0 top-3 h-1 rounded-full" aria-hidden />
        {ruler.today && ruler.next ? (
          <span
            className="border-warning absolute top-3.5 border-t-2 border-dashed"
            style={{
              left: `${String(ruler.today.percent)}%`,
              right: `${String(100 - ruler.next.percent)}%`,
            }}
            aria-hidden
          />
        ) : null}
        {ruler.marks.map((mark) => (
          <button
            key={mark.key}
            type="button"
            aria-label={`Visita a los ${formatOdometer(mark.km, usageUnit)}`}
            title={formatOdometer(mark.km, usageUnit)}
            onClick={() => {
              onSelect(mark.key);
            }}
            className="bg-foreground border-background absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 focus-visible:outline-2"
            style={{ left: `${String(mark.percent)}%` }}
          />
        ))}
        {ruler.today ? (
          <span
            className="bg-primary border-background absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
            style={{ left: `${String(ruler.today.percent)}%` }}
            aria-hidden
          />
        ) : null}
        {ruler.next ? (
          <span
            className="bg-warning border-background absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
            style={{ left: `${String(ruler.next.percent)}%` }}
            aria-hidden
          />
        ) : null}
      </div>
      <div className="text-muted-foreground flex flex-wrap justify-between gap-x-4 text-xs">
        <span>{formatOdometer(ruler.from, usageUnit)}</span>
        {ruler.today ? (
          <span className="text-primary font-medium">
            Hoy: {formatOdometer(ruler.today.km, usageUnit)}
          </span>
        ) : null}
        {ruler.next ? (
          <span className="text-warning font-medium">
            {ruler.next.label}: {formatOdometer(ruler.next.km, usageUnit)}
          </span>
        ) : (
          <span>{formatOdometer(ruler.to, usageUnit)}</span>
        )}
      </div>
    </div>
  );
}
