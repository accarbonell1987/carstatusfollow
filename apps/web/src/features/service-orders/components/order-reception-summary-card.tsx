import { Button, Card, CardContent, CardHeader, CardTitle } from '@core/ui';

import type { ReceptionSummary } from '../order-reception';

interface OrderReceptionSummaryCardProps {
  summary: ReceptionSummary;
  /** Brings the reception card into view. */
  onOpen: () => void;
}

/** How the vehicle came in, in three numbers, with a way to the full record. */
export function OrderReceptionSummaryCard({ summary, onOpen }: OrderReceptionSummaryCardProps) {
  const tiles = [
    { label: 'Combustible', value: summary.fuelLabel ?? '—' },
    { label: 'Testigos', value: summary.isRecorded ? String(summary.lightsCount) : '—' },
    { label: 'Daños', value: summary.isRecorded ? String(summary.damageCount) : '—' },
  ];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
        <CardTitle className="text-base">Recepción</CardTitle>
        <Button variant="ghost" size="sm" onClick={onOpen}>
          Ver / editar
        </Button>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-3 gap-2">
          {tiles.map((tile) => (
            <div key={tile.label} className="bg-muted/50 flex flex-col rounded-lg p-2.5">
              <dt className="text-muted-foreground text-xs">{tile.label}</dt>
              <dd className="text-lg font-semibold">{tile.value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
