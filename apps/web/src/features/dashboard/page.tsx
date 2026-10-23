'use client';

import { Button, Skeleton } from '@core/ui';
import { ClipboardPlusIcon, KanbanSquareIcon, RefreshCwIcon } from 'lucide-react';
import Link from 'next/link';

import { DashboardOverview } from './components';
import { useDashboard } from './hooks/use-dashboard';

import { usePermissions } from '@/hooks/use-permissions';
import { usePlan } from '@/hooks/use-plan';
import { useStaffSession } from '@/hooks/use-staff-session';
import { routes } from '@/shared';

const todayFormat = new Intl.DateTimeFormat('es-AR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

/** Data orchestration stays here; the overview only renders props. */
export function DashboardPage() {
  const { profile } = useStaffSession();
  const { canWriteRecords } = usePermissions();
  const { hasPortal, hasRepairs } = usePlan();
  const { summary, error, isLoading, refresh } = useDashboard();

  return (
    <main className="container mx-auto max-w-7xl space-y-6 px-4 py-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b pb-5">
        <div>
          <p className="text-muted-foreground text-sm">{profile.shop.name} · Operación diaria</p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Resumen del taller</h1>
          <p className="text-muted-foreground mt-1 text-sm first-letter:uppercase">
            {todayFormat.format(new Date())} · lo que necesita seguimiento hoy. Para mover órdenes,
            usá el tablero.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={isLoading}
            onClick={() => {
              void refresh();
            }}
          >
            <RefreshCwIcon />
            {isLoading ? 'Actualizando…' : 'Actualizar'}
          </Button>
          <Button variant="outline" asChild>
            <Link href={routes.serviceOrderBoard}>
              <KanbanSquareIcon />
              Abrir tablero
            </Link>
          </Button>
          {canWriteRecords ? (
            <Button asChild>
              <Link href={routes.newReception}>
                <ClipboardPlusIcon />
                Nueva recepción
              </Link>
            </Button>
          ) : null}
        </div>
      </header>
      {error ? (
        <div
          role="alert"
          className="border-destructive/50 text-destructive rounded-lg border p-4 text-sm"
        >
          <p>
            {summary
              ? 'No se pudo actualizar. Se muestran los últimos datos disponibles.'
              : 'No se pudo cargar el resumen.'}{' '}
            {error}
          </p>
          <Button
            className="mt-3"
            variant="outline"
            disabled={isLoading}
            onClick={() => {
              void refresh();
            }}
          >
            Reintentar
          </Button>
        </div>
      ) : null}
      {!summary && isLoading ? (
        <div aria-label="Cargando resumen" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : null}
      {summary ? (
        <DashboardOverview
          summary={summary}
          canWriteRecords={canWriteRecords}
          currency={profile.shop.currency}
          hasAppointments={hasPortal}
          hasRepairs={hasRepairs}
        />
      ) : null}
    </main>
  );
}
