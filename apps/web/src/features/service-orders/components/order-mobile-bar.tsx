import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@core/ui';
import { EllipsisIcon } from 'lucide-react';

import { splitStatusActions } from '../order-status-flow';
import type { ServiceOrderStatus } from '../service-orders.types';

import { formatMoney } from '@/shared';

interface OrderMobileBarProps {
  status: ServiceOrderStatus;
  total: number;
  currency: string;
  isSaving: boolean;
  onChange: (status: ServiceOrderStatus) => void;
}

/** On a phone the total and the next step stay on screen while the page scrolls. */
export function OrderMobileBar({
  status,
  total,
  currency,
  isSaving,
  onChange,
}: OrderMobileBarProps) {
  const { primary, secondary } = splitStatusActions(status);

  return (
    <div className="bg-card fixed inset-x-0 bottom-0 z-20 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <div className="mx-auto flex max-w-xl items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-muted-foreground text-xs">Total</span>
          <span className="truncate text-lg leading-tight font-semibold">
            {formatMoney(total, currency)}
          </span>
        </div>
        {secondary.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Más acciones">
                <EllipsisIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {secondary.map((action) => (
                <DropdownMenuItem
                  key={action.status}
                  disabled={isSaving}
                  className={action.isDestructive ? 'text-destructive' : undefined}
                  onSelect={() => {
                    onChange(action.status);
                  }}
                >
                  {action.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        {primary ? (
          <Button
            disabled={isSaving}
            onClick={() => {
              onChange(primary.status);
            }}
          >
            {primary.label}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
