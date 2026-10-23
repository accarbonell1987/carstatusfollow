import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@core/ui';
import { BellOffIcon } from 'lucide-react';

import type { Customer } from '../customers.types';
import type { CustomerSummary } from '../hooks';

import { CustomerAvatar } from './customer-avatar';

interface CustomerSummaryCardProps {
  summary: CustomerSummary;
  /** Portal use is only counted when the plan includes the portal. */
  hasPortal: boolean;
  onSelect: (customer: Customer) => void;
}

function Count({ label, value, tone }: { label: string; value: number | null; tone: string }) {
  return (
    <div className={`flex flex-col gap-0.5 rounded-md px-3 py-2 ${tone}`}>
      <span className="text-xs">{label}</span>
      <span className="text-xl font-bold tabular-nums">{value ?? '—'}</span>
    </div>
  );
}

/** With no customer picked, the panel counts who hears from the shop and who cannot. */
export function CustomerSummaryCard({ summary, hasPortal, onSelect }: CustomerSummaryCardProps) {
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Los clientes del taller</CardTitle>
          <CardDescription>Tocá uno de la lista para ver su ficha acá.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-3 gap-2">
          <Count label="Clientes" value={summary.total} tone="bg-muted" />
          <Count
            label="Reciben avisos"
            value={summary.getNotices}
            tone="bg-success/15 text-success"
          />
          {hasPortal ? (
            <Count
              label="Usan el portal"
              value={summary.usePortal}
              tone="bg-primary/10 text-primary"
            />
          ) : null}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BellOffIcon className="text-muted-foreground size-4" />
            No se les puede avisar
          </CardTitle>
          <CardDescription>
            Sin teléfono ni email: cuando el vehículo esté listo, nadie se entera.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {summary.unreachable.length === 0 ? (
            <p className="text-muted-foreground text-sm">Todos tienen cómo recibir un aviso.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {summary.unreachable.map((customer) => (
                <li key={customer.id}>
                  <button
                    type="button"
                    className="bg-warning/10 hover:bg-warning/15 flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm"
                    onClick={() => {
                      onSelect(customer);
                    }}
                  >
                    <CustomerAvatar name={customer.name} kind={customer.kind} size="sm" />
                    <span className="min-w-0 flex-1 truncate font-medium">{customer.name}</span>
                    <span className="text-warning text-xs font-semibold">Completar datos</span>
                  </button>
                </li>
              ))}
              {summary.unreachableTotal > summary.unreachable.length ? (
                <li className="text-muted-foreground text-xs">
                  Y {summary.unreachableTotal - summary.unreachable.length} más.
                </li>
              ) : null}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
