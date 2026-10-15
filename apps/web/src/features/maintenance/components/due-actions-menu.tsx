import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@core/ui';
import { MoreHorizontalIcon } from 'lucide-react';
import Link from 'next/link';

import { snoozeOptions } from '../maintenance.constants';
import { addDays, describeDueVehicle, type MaintenanceDue } from '../maintenance.types';

import { routes } from '@/shared';

interface DueActionsMenuProps {
  due: MaintenanceDue;
  today: string;
  isBusy: boolean;
  /** Without it the follow-up actions are hidden: the role cannot postpone or dismiss. */
  canFollowUp: boolean;
  onSnooze: (until: string) => void;
  onPickDate: () => void;
  onWake: () => void;
  onDismiss: () => void;
}

export function DueActionsMenu({
  due,
  today,
  isBusy,
  canFollowUp,
  onSnooze,
  onPickDate,
  onWake,
  onDismiss,
}: DueActionsMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          disabled={isBusy}
          aria-label={`Acciones para ${describeDueVehicle(due.vehicle)}`}
        >
          <MoreHorizontalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {canFollowUp ? (
          <>
            {due.snoozed ? (
              <DropdownMenuItem onSelect={onWake}>Volver a la lista</DropdownMenuItem>
            ) : null}
            <DropdownMenuLabel className="text-muted-foreground text-xs font-normal">
              Posponer
            </DropdownMenuLabel>
            {snoozeOptions.map((option) => (
              <DropdownMenuItem
                key={option.days}
                onSelect={() => {
                  onSnooze(addDays(today, option.days));
                }}
              >
                {option.label}
              </DropdownMenuItem>
            ))}
            <DropdownMenuItem onSelect={onPickDate}>Elegir fecha…</DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuItem asChild>
          <Link href={routes.vehicleHistory(due.vehicle.id)}>Ver historial del vehículo</Link>
        </DropdownMenuItem>
        {canFollowUp ? (
          <DropdownMenuItem className="text-destructive" onSelect={onDismiss}>
            Descartar
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
