'use client';

import { Alert, AlertDescription, Button } from '@core/ui';
import { SquareKanbanIcon } from 'lucide-react';
import { useState } from 'react';

import { OrderBoardColumn, OrdersViewSwitch } from './components';
import { useOrderBoard } from './hooks';

import { useOpenRepairStageLinks } from '@/hooks/use-repair-links';
import { useVehicleCovers } from '@/hooks/use-vehicle-covers';

/** Open work by status, so the shop sees at a glance what is waiting and what is done. */
export function ServiceOrderBoardPage() {
  const { columns, isLoading, loadError, movingId, moveOrder, reload } = useOrderBoard();
  const stageLinks = useOpenRepairStageLinks();
  const covers = useVehicleCovers(
    columns.flatMap((column) => column.orders.map((order) => order.vehicle.id))
  );
  // One clock per visit: every card's "Hace N días" agrees with its neighbors.
  const [now] = useState(() => new Date());

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <SquareKanbanIcon className="text-primary h-8 w-8" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Tablero</h1>
            <p className="text-muted-foreground text-sm">
              Lo que está en el taller, por estado. Movés una orden desde su menú.
            </p>
          </div>
        </div>
        <OrdersViewSwitch active="board" />
      </div>

      {loadError ? (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription className="flex items-center justify-between gap-4">
            {loadError}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void reload();
              }}
            >
              Reintentar
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {isLoading ? (
        <p className="text-muted-foreground text-sm">Cargando el tablero…</p>
      ) : (
        // On a phone each column takes most of the width and snaps into place, so the next one
        // peeking in from the side says there is more to swipe.
        <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:snap-none">
          {columns.map((column) => (
            <OrderBoardColumn
              key={column.status}
              column={column}
              covers={covers}
              now={now}
              movingId={movingId}
              stageLinks={stageLinks}
              onMove={(order, status) => {
                void moveOrder(order, status);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
