'use client';

import { Checkbox } from '@core/ui';

import { formatMoney } from '../money';

import type { IntakeProposalItem } from '@/types/entities';

interface ProposalItemsProps {
  items: readonly IntakeProposalItem[];
  currency: string;
  /** Which items stay, by position; without it the list only shows them. */
  selected?: readonly number[] | undefined;
  onToggle?: ((index: number, isSelected: boolean) => void) | undefined;
  isDisabled?: boolean | undefined;
}

/**
 * The jobs and parts the assistant suggests, with the catalog's price or "Nuevo, sin precio"
 * for something the catalog does not have. The same list in the owner's try and in the order.
 */
export function ProposalItems({
  items,
  currency,
  selected,
  onToggle,
  isDisabled,
}: ProposalItemsProps) {
  if (items.length === 0) {
    return <p className="text-muted-foreground text-sm">No sugirió trabajos ni repuestos.</p>;
  }
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item, index) => {
        const id = `proposal-item-${String(index)}`;
        const quantity = item.quantity === 1 ? '' : `${String(item.quantity)} × `;
        return (
          // Positions are stable: the list comes from one draft and never reorders.
          <li key={index} className="flex items-start gap-3 text-sm">
            {selected && onToggle ? (
              <Checkbox
                id={id}
                className="mt-0.5"
                checked={selected.includes(index)}
                disabled={isDisabled === true}
                onCheckedChange={(checked) => {
                  onToggle(index, checked === true);
                }}
              />
            ) : null}
            <label htmlFor={id} className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-3">
              <span className="min-w-0">
                {quantity}
                {item.description}
                <span className="text-muted-foreground">
                  {item.kind === 'labor' ? ' · trabajo' : ' · repuesto'}
                </span>
              </span>
              {item.unitPrice === null ? (
                // The warning colour goes on the border only: as text it would not reach 4.5:1.
                <span className="border-warning rounded-md border px-2 py-0.5 text-xs font-medium">
                  Nuevo, sin precio
                </span>
              ) : (
                <span className="tabular-nums">{formatMoney(item.unitPrice, currency)}</span>
              )}
            </label>
          </li>
        );
      })}
    </ul>
  );
}
