/**
 * The rows of a `DataTable` as cards, for phones: a table wide enough for every column only
 * fits sideways there, and its actions end up out of sight. Each card shows the columns that
 * chose a mobile slot, the row's actions in a ⋯ menu and, with a detail page, the arrow to it.
 */
import { Button } from '@core/ui';
import { ChevronRightIcon } from 'lucide-react';
import Link from 'next/link';
import type { MouseEvent, ReactNode } from 'react';

import type { DataTableMobileColumns, DataTableRowAction } from '../data-table';

import { RowActionsMenu } from './data-table-row-actions';

interface DataTableCardsProps<T> {
  items: T[];
  slots: DataTableMobileColumns<T>;
  getRowKey: (item: T) => string;
  getRowLabel: (item: T) => string;
  getRowHref?: ((item: T) => string) | undefined;
  rowActions?: ((item: T) => DataTableRowAction[]) | undefined;
  onRowClick: (event: MouseEvent<HTMLElement>, href: string) => void;
  /** Loading or empty text, shown instead of the cards. */
  message: ReactNode | null;
}

export function DataTableCards<T>({
  items,
  slots,
  getRowKey,
  getRowLabel,
  getRowHref,
  rowActions,
  onRowClick,
  message,
}: DataTableCardsProps<T>) {
  if (message !== null) {
    return typeof message === 'string' ? (
      <p className="text-muted-foreground px-4 py-12 text-center text-sm">{message}</p>
    ) : (
      message
    );
  }

  return (
    <ul className="divide-y">
      {items.map((item) => {
        const href = getRowHref?.(item);
        const actions = rowActions?.(item) ?? [];
        const rowLabel = getRowLabel(item);
        const handleClick = href
          ? (event: MouseEvent<HTMLElement>) => {
              onRowClick(event, href);
            }
          : undefined;
        return (
          <li
            key={getRowKey(item)}
            className={href ? 'hover:bg-muted/50 cursor-pointer' : undefined}
            onClick={handleClick}
            onAuxClick={handleClick}
          >
            <div className="flex items-start gap-2 p-4">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 font-medium">
                    {slots.title.map((column) => (
                      <div key={column.key}>{column.render(item)}</div>
                    ))}
                  </div>
                  {slots.aside.length > 0 ? (
                    <div className="flex shrink-0 items-center gap-2 text-sm">
                      {slots.aside.map((column) => (
                        <div key={column.key}>{column.render(item)}</div>
                      ))}
                    </div>
                  ) : null}
                </div>
                {slots.detail.map((column) => (
                  <div key={column.key} className="text-muted-foreground text-sm">
                    {column.render(item)}
                  </div>
                ))}
                {slots.footer.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {slots.footer.map((column) => (
                      <div key={column.key}>{column.render(item)}</div>
                    ))}
                  </div>
                ) : null}
              </div>
              {actions.length > 0 ? <RowActionsMenu actions={actions} rowLabel={rowLabel} /> : null}
              {href ? (
                <Button variant="ghost" size="icon-sm" asChild>
                  <Link href={href} aria-label={`Abrir ${rowLabel}`}>
                    <ChevronRightIcon />
                  </Link>
                </Button>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
