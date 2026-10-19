/**
 * A row's icon actions, drawn two ways from the same list: icon buttons on a wide screen, and
 * a ⋯ menu with each action's label on a phone, where five icons in a row do not fit.
 */
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@core/ui';
import { MoreHorizontalIcon } from 'lucide-react';

import type { DataTableRowAction } from '../data-table';

interface RowActionsProps {
  actions: DataTableRowAction[];
  /** Names the row for screen readers, since the buttons only show an icon: "Editar · AC101ZZ". */
  rowLabel: string;
}

export function RowActionButtons({ actions, rowLabel }: RowActionsProps) {
  return (
    <div className="flex justify-end gap-1">
      {actions.map(({ key, label, title, icon: Icon, onSelect, isDisabled, isDestructive }) => (
        <Button
          key={key}
          variant={isDestructive ? 'ghost-destructive' : 'ghost'}
          size="icon-sm"
          aria-label={`${label} · ${rowLabel}`}
          title={title ?? label}
          disabled={isDisabled}
          onClick={onSelect}
        >
          <Icon />
        </Button>
      ))}
    </div>
  );
}

export function RowActionsMenu({ actions, rowLabel }: RowActionsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Acciones de ${rowLabel}`}>
          <MoreHorizontalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {actions.map(({ key, label, icon: Icon, onSelect, isDisabled, isDestructive }) => (
          <DropdownMenuItem
            key={key}
            disabled={isDisabled === true}
            className={isDestructive ? 'text-destructive-accent' : undefined}
            onSelect={onSelect}
          >
            <Icon />
            {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
