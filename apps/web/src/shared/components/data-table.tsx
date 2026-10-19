'use client';

/**
 * Every list in the shop: a table on wide screens and, on a phone, one card per row when the
 * columns say what goes on the card (see `DataTableMobileSlot`). With `getRowHref` the whole
 * row leads to its detail page, with the arrow (>) at the end as the real link; with
 * `rowActions` the row's icon actions are buttons on a wide screen and a ⋯ menu on a phone.
 */
import {
  Button,
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@core/ui';
import { ChevronRightIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useMemo, type MouseEvent, type ReactNode } from 'react';

import {
  getRowClickAction,
  splitMobileColumns,
  type DataTableColumn,
  type DataTableRowAction,
} from '../data-table';

import { DataTableCards } from './data-table-cards';
import { RowActionButtons } from './data-table-row-actions';

export type { DataTableColumn, DataTableRowAction } from '../data-table';

/** Clicks on these, inside a row, do their own thing instead of opening the row. */
const CONTROL_SELECTOR =
  'a, button, input, select, textarea, label, [role="menuitem"], [role="checkbox"], [role="switch"]';

export interface DataTableProps<T> {
  /** Array of items to display */
  items: T[];
  /** Column definitions */
  columns: DataTableColumn<T>[];
  /** Key extractor for each item */
  getRowKey: (item: T) => string;
  /**
   * Names the row for the arrow, the action buttons and the ⋯ menu, since they only show an
   * icon: "Abrir AC101ZZ", "Editar · AC101ZZ". Required with `getRowHref` or `rowActions`.
   */
  getRowLabel?: ((item: T) => string) | undefined;
  /** The row's detail page. Makes the whole row clickable and adds the arrow (>). */
  getRowHref?: ((item: T) => string) | undefined;
  /** The row's icon actions, such as edit and delete; leave out the ones the person cannot use. */
  rowActions?: ((item: T) => DataTableRowAction[]) | undefined;
  /** Whether data is loading */
  loading?: boolean;
  /** Message to show when no items */
  emptyMessage?: string;
  /** Shown instead of `emptyMessage` when there are no items, such as an `EmptyState`. */
  empty?: ReactNode;
  /** Number of columns for loading/empty states */
  columnCount?: number;
  /** Enable row selection with checkboxes */
  selectable?: boolean;
  /** Currently selected row IDs (controlled) */
  selectedIds?: string[];
  /** Callback when selection changes */
  onSelectionChange?: (ids: string[]) => void;
}

export function DataTable<T>({
  items,
  columns,
  getRowKey,
  getRowLabel = getRowKey,
  getRowHref,
  rowActions,
  loading = false,
  emptyMessage = 'No hay resultados.',
  empty,
  columnCount,
  selectable = false,
  selectedIds = [],
  onSelectionChange,
}: DataTableProps<T>) {
  const router = useRouter();
  const slots = useMemo(() => splitMobileColumns(columns), [columns]);
  // A table whose columns chose nothing for the card keeps the table on a phone too.
  const hasCards = slots.title.length > 0;
  const hasActionsColumn = rowActions !== undefined;
  const hasLinkColumn = getRowHref !== undefined;

  // Calculate colSpan including the checkbox, actions and arrow columns
  const baseColSpan = columnCount ?? columns.length;
  const colSpan =
    baseColSpan + (selectable ? 1 : 0) + (hasActionsColumn ? 1 : 0) + (hasLinkColumn ? 1 : 0);

  // Get all row IDs for the current page
  const allRowIds = useMemo(() => items.map((item) => getRowKey(item)), [items, getRowKey]);

  // Selection state calculations
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allSelected = useMemo(
    () => allRowIds.length > 0 && allRowIds.every((id) => selectedSet.has(id)),
    [allRowIds, selectedSet]
  );
  const someSelected = useMemo(
    () => allRowIds.some((id) => selectedSet.has(id)) && !allSelected,
    [allRowIds, selectedSet, allSelected]
  );

  // Handle select all / deselect all for current page
  const handleSelectAll = useCallback(
    (checked: boolean) => {
      if (!onSelectionChange) return;

      if (checked) {
        // Add all current page items to selection
        const newSelection = new Set(selectedIds);
        allRowIds.forEach((id) => newSelection.add(id));
        onSelectionChange(Array.from(newSelection));
      } else {
        // Remove all current page items from selection
        const newSelection = selectedIds.filter((id) => !allRowIds.includes(id));
        onSelectionChange(newSelection);
      }
    },
    [onSelectionChange, selectedIds, allRowIds]
  );

  // Handle individual row selection toggle
  const handleRowSelect = useCallback(
    (rowId: string, checked: boolean) => {
      if (!onSelectionChange) return;

      if (checked) {
        onSelectionChange([...selectedIds, rowId]);
      } else {
        onSelectionChange(selectedIds.filter((id) => id !== rowId));
      }
    },
    [onSelectionChange, selectedIds]
  );

  // Behaves like a link: Ctrl/Cmd or the middle button open a new tab.
  const handleRowClick = (event: MouseEvent<HTMLElement>, href: string) => {
    const { target } = event;
    const action = getRowClickAction({
      isOnControl: target instanceof Element && target.closest(CONTROL_SELECTOR) !== null,
      isInsideRow: target instanceof Node && event.currentTarget.contains(target),
      hasTextSelection: (window.getSelection()?.toString() ?? '') !== '',
      button: event.button,
      isModified: event.ctrlKey || event.metaKey,
    });
    if (action === 'open') {
      router.push(href);
    } else if (action === 'open-in-new-tab') {
      window.open(href, '_blank', 'noopener');
    }
  };

  const message: ReactNode = loading
    ? 'Cargando…'
    : items.length === 0
      ? (empty ?? emptyMessage)
      : null;
  // An EmptyState brings its own spacing and colors; plain text gets the muted box.
  const isPlainMessage = typeof message === 'string';

  const table = (
    <Table>
      <TableHeader>
        <TableRow>
          {selectable && (
            <TableHead className="w-12">
              <Checkbox
                checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                onCheckedChange={(checked) => {
                  handleSelectAll(checked === true);
                }}
                aria-label="Seleccionar todas las filas"
              />
            </TableHead>
          )}
          {columns.map((column) => (
            <TableHead
              key={column.key}
              className={`${column.width ?? ''} ${column.align === 'right' ? 'text-right' : ''}`}
            >
              {column.header}
            </TableHead>
          ))}
          {hasActionsColumn ? <TableHead className="w-px" /> : null}
          {hasLinkColumn ? <TableHead className="w-12" /> : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {message !== null ? (
          <TableRow>
            <TableCell
              colSpan={colSpan}
              className={isPlainMessage ? 'text-muted-foreground h-32 text-center' : undefined}
            >
              {message}
            </TableCell>
          </TableRow>
        ) : (
          items.map((item) => {
            const rowId = getRowKey(item);
            const isSelected = selectedSet.has(rowId);
            const href = getRowHref?.(item);
            const handleClick = href
              ? (event: MouseEvent<HTMLElement>) => {
                  handleRowClick(event, href);
                }
              : undefined;

            return (
              <TableRow
                key={rowId}
                data-state={isSelected ? 'selected' : undefined}
                className={href ? 'cursor-pointer' : undefined}
                onClick={handleClick}
                onAuxClick={handleClick}
              >
                {selectable && (
                  <TableCell className="w-12">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={(checked) => {
                        handleRowSelect(rowId, checked === true);
                      }}
                      aria-label={`Seleccionar fila ${rowId}`}
                    />
                  </TableCell>
                )}
                {columns.map((column) => (
                  <TableCell
                    key={column.key}
                    className={column.align === 'right' ? 'text-right' : ''}
                  >
                    {column.render(item)}
                  </TableCell>
                ))}
                {rowActions ? (
                  <TableCell>
                    <RowActionButtons actions={rowActions(item)} rowLabel={getRowLabel(item)} />
                  </TableCell>
                ) : null}
                {hasLinkColumn ? (
                  <TableCell className="text-right">
                    {href ? (
                      <Button variant="ghost" size="icon-sm" asChild>
                        <Link href={href} aria-label={`Abrir ${getRowLabel(item)}`}>
                          <ChevronRightIcon />
                        </Link>
                      </Button>
                    ) : null}
                  </TableCell>
                ) : null}
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );

  if (!hasCards) {
    return table;
  }

  return (
    <>
      <div className="hidden md:block">{table}</div>
      <div className="md:hidden">
        <DataTableCards
          items={items}
          slots={slots}
          getRowKey={getRowKey}
          getRowLabel={getRowLabel}
          getRowHref={getRowHref}
          rowActions={rowActions}
          onRowClick={handleRowClick}
          message={message}
        />
      </div>
    </>
  );
}
