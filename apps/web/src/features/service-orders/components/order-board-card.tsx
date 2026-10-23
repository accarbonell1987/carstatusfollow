import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@core/ui';
import { MoreHorizontalIcon } from 'lucide-react';
import Link from 'next/link';

import { statusActions } from '../service-orders.constants';
import {
  describeTimeInShop,
  describeVehicle,
  type ServiceOrderStatus,
  type ServiceOrderSummary,
} from '../service-orders.types';

import { routes, type RepairStageLink as StageLink } from '@/shared';
import { RepairStageLink, VehicleThumbnail } from '@/shared/components';

interface OrderBoardCardProps {
  order: ServiceOrderSummary;
  coverUrl: string | undefined;
  now: Date;
  isMoving: boolean;
  stageLink?: StageLink | undefined;
  onMove: (status: ServiceOrderStatus) => void;
}

export function OrderBoardCard({
  order,
  coverUrl,
  now,
  isMoving,
  stageLink,
  onMove,
}: OrderBoardCardProps) {
  const actions = statusActions[order.status];

  return (
    <article className="bg-background rounded-lg border p-3 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <Link
          href={routes.serviceOrder(order.id)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-sm focus-visible:outline-2"
        >
          <VehicleThumbnail url={coverUrl} size="md" />
          <div className="min-w-0">
            <span className="text-muted-foreground font-mono text-xs">#{order.number}</span>
            <h3 className="truncate text-sm font-medium">{describeVehicle(order.vehicle)}</h3>
            <p className="text-muted-foreground truncate text-xs">{order.customer.name}</p>
          </div>
        </Link>
        {actions.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                className="shrink-0"
                disabled={isMoving}
                aria-label={`Cambiar estado de la orden #${String(order.number)}`}
              >
                <MoreHorizontalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {actions.map((action) => (
                <DropdownMenuItem
                  key={action.status}
                  className={action.isDestructive ? 'text-destructive' : undefined}
                  onSelect={() => {
                    onMove(action.status);
                  }}
                >
                  <action.icon />
                  {action.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
      {stageLink ? (
        <div className="mt-2">
          <RepairStageLink link={stageLink} variant="chip" />
        </div>
      ) : null}
      {order.complaint ? <p className="mt-2 line-clamp-2 text-xs">{order.complaint}</p> : null}
      <p className="text-muted-foreground mt-2 text-xs">
        {describeTimeInShop(order.openedAt, now)}
      </p>
    </article>
  );
}
