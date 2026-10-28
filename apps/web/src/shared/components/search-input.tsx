'use client';

import { SearchIcon } from 'lucide-react';

import { DictatedInput } from './dictated-input';

export interface SearchInputProps {
  /** Current search value */
  value: string;
  /** Callback when search value changes */
  onChange: (value: string) => void;
  /** Placeholder text */
  placeholder?: string;
  /** Additional class name */
  className?: string;
  /** Accessible label for the input */
  label?: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Buscar…',
  className = '',
  label = 'Buscar',
}: SearchInputProps) {
  return (
    <div className={`relative max-w-sm flex-1 ${className}`}>
      <SearchIcon
        className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
        aria-hidden="true"
      />
      <DictatedInput
        type="search"
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className="pl-9"
        aria-label={label}
      />
    </div>
  );
}
