/**
 * The rules behind `DataTable`, kept apart from React so they are testable: what a click on a
 * row does, and which columns a row shows as a card on a phone.
 */
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Where a column goes when the row is drawn as a card on a phone. Columns without one are
 * left out of the card: a phone has room for what identifies the row, not for every column.
 * - `title`: the card's first line, what identifies the row.
 * - `detail`: a line under the title, in smaller text.
 * - `aside`: next to the title on the right, such as a status, an amount or a menu.
 * - `footer`: at the bottom of the card, for buttons that must stay visible.
 */
export type DataTableMobileSlot = 'title' | 'detail' | 'aside' | 'footer';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  /** Width class (e.g., "w-16", "w-32") */
  width?: string | undefined;
  align?: 'left' | 'center' | 'right' | undefined;
  render: (item: T) => ReactNode;
  mobile?: DataTableMobileSlot | undefined;
}

/**
 * An icon action on a row, such as edit or delete. On a wide screen it is an icon button with
 * the label as its accessible name; on a phone the actions of a row go into its ⋯ menu.
 */
export interface DataTableRowAction {
  key: string;
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  /** Longer text shown on hover, when the label alone does not explain the icon. */
  title?: string | undefined;
  isDisabled?: boolean | undefined;
  /** Deleting and the like: painted as a warning. */
  isDestructive?: boolean | undefined;
}

export type DataTableMobileColumns<T> = Record<DataTableMobileSlot, DataTableColumn<T>[]>;

export function splitMobileColumns<T>(columns: DataTableColumn<T>[]): DataTableMobileColumns<T> {
  const slots: DataTableMobileColumns<T> = { title: [], detail: [], aside: [], footer: [] };
  for (const column of columns) {
    if (column.mobile) {
      slots[column.mobile].push(column);
    }
  }
  return slots;
}

export interface RowClick {
  /** The click landed on a button, link, field or menu inside the row. */
  isOnControl: boolean;
  /**
   * The click target is inside the row in the page. Dialogs and menus opened from a row
   * render elsewhere in the page, but React still delivers their clicks to the row.
   */
  isInsideRow: boolean;
  /** The person was selecting text, for example to copy a plate. */
  hasTextSelection: boolean;
  /** 0 is the main button, 1 the middle one (the wheel). */
  button: number;
  isModified: boolean;
}

export type RowClickAction = 'ignore' | 'open' | 'open-in-new-tab';

/** What a click on a row with a detail page does, mirroring how a link would behave. */
export function getRowClickAction(click: RowClick): RowClickAction {
  if (click.isOnControl || !click.isInsideRow || click.hasTextSelection) {
    return 'ignore';
  }
  if (click.button === 1 || click.isModified) {
    return 'open-in-new-tab';
  }
  return click.button === 0 ? 'open' : 'ignore';
}

/**
 * The actions a row offers, from a list where the ones the person may not use are written
 * as `null`: `pickRowActions(onEdit ? { ...edit } : null, onDelete ? { ...delete } : null)`.
 */
export function pickRowActions(...actions: (DataTableRowAction | null)[]): DataTableRowAction[] {
  return actions.filter((action): action is DataTableRowAction => action !== null);
}
