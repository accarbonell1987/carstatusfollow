'use client';

import { Alert, AlertDescription, Button } from '@core/ui';
import { SquareKanbanIcon } from 'lucide-react';
import { useState } from 'react';

import { OrderBoardColumn, OrdersViewSwitch } from './components';
import { useOrderBoard } from './hooks';

import { useOpenRepairStageLinks } from '@/hooks/use-repair-links';

/** Open work by status, so the shop sees at a glance what is waiting and what is done. */
export function ServiceOrderBoardPage() {
  const { columns, isLoading, loadError, movingId, moveOrder, reload } = useOrderBoard();
  const stageLinks = useOpenRepairStageLinks();
  // One clock per visit: every card's "Hace N días" agrees with its neighbors.
  const [now] = useState(() => new Date());

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <SquareKanbanIcon className="text-primary h-8 w-8" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Tablero</h1>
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
        <div className="flex gap-3 overflow-x-auto pb-2">
          {columns.map((column) => (
            <OrderBoardColumn
              key={column.status}
              column={column}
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
