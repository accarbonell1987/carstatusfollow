import Link from 'next/link';

import type { BoardColumn } from '../hooks';
import { statusLabels } from '../service-orders.constants';
import type { ServiceOrderStatus, ServiceOrderSummary } from '../service-orders.types';

import { OrderBoardCard } from './order-board-card';

import { routes, type RepairStageLink } from '@/shared';

interface OrderBoardColumnProps {
  column: BoardColumn;
  /** Each vehicle's cover link, by vehicle id. */
  covers: Record<string, string>;
  now: Date;
  movingId: string | null;
  /** Orders that are a stage of an open repair; their cards say which. */
  stageLinks: ReadonlyMap<string, RepairStageLink>;
  onMove: (order: ServiceOrderSummary, status: ServiceOrderStatus) => void;
}

export function OrderBoardColumn({
  column,
  covers,
  now,
  movingId,
  stageLinks,
  onMove,
}: OrderBoardColumnProps) {
  const hidden = column.total - column.orders.length;

  return (
    <section
      className="bg-muted/50 flex w-[85%] shrink-0 snap-start flex-col gap-2 rounded-lg p-2 sm:w-auto sm:min-w-64 sm:flex-1 sm:shrink"
      aria-label={statusLabels[column.status]}
    >
      <header className="flex items-center justify-between px-1 py-1">
        <h2 className="text-sm font-semibold">{statusLabels[column.status]}</h2>
        <span className="text-muted-foreground text-xs">{column.total}</span>
      </header>
      {column.orders.length === 0 ? (
        <p className="text-muted-foreground px-1 py-4 text-center text-xs">Sin órdenes</p>
      ) : (
        column.orders.map((order) => (
          <OrderBoardCard
            key={order.id}
            order={order}
            coverUrl={covers[order.vehicle.id]}
            now={now}
            isMoving={movingId === order.id}
            stageLink={stageLinks.get(order.id)}
            onMove={(status) => {
              onMove(order, status);
            }}
          />
        ))
      )}
      {hidden > 0 ? (
        <Link href={routes.serviceOrders} className="text-primary px-1 text-xs hover:underline">
          Y {hidden} más en la lista
        </Link>
      ) : null}
    </section>
  );
}
