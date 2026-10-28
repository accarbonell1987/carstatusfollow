'use client';

import { cn, ToggleGroup, ToggleGroupItem } from '@core/ui';
import type { ReactNode } from 'react';

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  /** The option's name for screen readers when `label` is only an icon. */
  ariaLabel?: string | undefined;
}

export interface SegmentedControlProps<T extends string> {
  value: T;
  options: SegmentedOption<T>[];
  onChange: (value: T) => void;
  /** What the group picks, for screen readers ("Tipo", "Vista", "Ordenar por"). */
  label: string;
  className?: string | undefined;
}

/**
 * One choice among a few, on a muted track with the picked option raised: the list toolbars
 * (Todos / Personas / Empresas, Lista / Fotos, Fecha / Kilometraje / Tipo). Picking the current
 * option again keeps it, so there is always one. The track is as tall as a button or an input
 * (h-9), so it lines up with the search box and the actions next to it.
 */
export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: SegmentedControlProps<T>) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(next) => {
        const picked = options.find((option) => option.value === next);
        if (picked) {
          onChange(picked.value);
        }
      }}
      aria-label={label}
      className={cn('bg-muted h-9 rounded-lg p-1', className)}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          aria-label={option.ariaLabel}
          className="text-muted-foreground data-[state=on]:bg-background data-[state=on]:text-foreground h-7 min-w-7 rounded-md px-3 hover:bg-transparent data-[state=on]:shadow-sm"
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
