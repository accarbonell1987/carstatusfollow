import { Card, CardContent, cn } from '@core/ui';

import type { KmRuler } from '../history-tree';

const numberFormat = new Intl.NumberFormat('es-AR');

interface KmRulerCardProps {
  ruler: KmRuler;
  selectedKey: string | null;
  /** Names each mark for its tooltip and screen readers. */
  describe: (key: string) => string;
  onSelect: (key: string) => void;
}

/** The visits laid along the odometer, with the next service due by km at its end. */
export function KmRulerCard({ ruler, selectedKey, describe, onSelect }: KmRulerCardProps) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-2">
        <div className="relative h-7" role="group" aria-label="Visitas por kilometraje">
          <div className="bg-muted absolute inset-x-0 top-3 h-1 rounded-full" aria-hidden />
          {ruler.next ? (
            <span
              className="border-warning absolute top-1 h-5 border-l-2 border-dashed"
              style={{ left: `${String(ruler.next.percent)}%` }}
              aria-hidden
            />
          ) : null}
          {ruler.marks.map((mark) => {
            const isSelected = mark.key === selectedKey;
            return (
              <button
                key={mark.key}
                type="button"
                title={describe(mark.key)}
                aria-label={describe(mark.key)}
                aria-pressed={isSelected}
                onClick={() => {
                  onSelect(mark.key);
                }}
                className={cn(
                  'border-background absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-all focus-visible:outline-2',
                  mark.kind === 'repair' ? 'bg-warning' : 'bg-primary',
                  isSelected ? 'ring-primary size-4.5 ring-2' : 'size-3'
                )}
                style={{ left: `${String(mark.percent)}%` }}
              />
            );
          })}
        </div>
        <div className="text-muted-foreground flex flex-wrap justify-between gap-x-4 text-xs">
          <span>{numberFormat.format(ruler.from)} km</span>
          {ruler.next ? (
            <span>
              Próximo service: {numberFormat.format(ruler.next.km)} km · {ruler.next.label}
            </span>
          ) : null}
          <span>{numberFormat.format(ruler.to)} km</span>
        </div>
      </CardContent>
    </Card>
  );
}
