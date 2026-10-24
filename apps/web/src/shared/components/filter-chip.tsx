'use client';

import { Toggle } from '@core/ui';
import { CheckIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export interface FilterChipProps {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
  children: ReactNode;
}

/** A quick filter of a list toolbar: a rounded chip that turns primary, with a check, when on. */
export function FilterChip({ isOn, onChange, children }: FilterChipProps) {
  return (
    <Toggle
      variant="outline"
      size="sm"
      className="text-muted-foreground data-[state=on]:border-primary data-[state=on]:bg-primary/10 data-[state=on]:text-primary rounded-full px-3"
      pressed={isOn}
      onPressedChange={onChange}
    >
      {isOn ? <CheckIcon aria-hidden="true" /> : null}
      {children}
    </Toggle>
  );
}
