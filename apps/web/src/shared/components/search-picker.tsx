'use client';

import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@core/ui';
import { ChevronsUpDownIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export interface SearchOption {
  id: string;
  label: string;
  /** Second line under the label, such as a plate or a phone. */
  detail?: string | undefined;
}

export interface SearchPickerProps {
  id: string;
  selected: SearchOption | null;
  options: SearchOption[];
  search: string;
  isOpen: boolean;
  isLoading: boolean;
  placeholder: string;
  searchPlaceholder: string;
  emptyMessage: string;
  /** Shown under the empty message once a search finds nothing, such as a "create it" button. */
  emptyAction?: ReactNode | undefined;
  onOpenChange: (isOpen: boolean) => void;
  onSearchChange: (search: string) => void;
  onSelect: (option: SearchOption) => void;
}

/** Searchable list; filtering happens on the API, so cmdk's own filter is off. */
export function SearchPicker({
  id,
  selected,
  options,
  search,
  isOpen,
  isLoading,
  placeholder,
  searchPlaceholder,
  emptyMessage,
  emptyAction,
  onOpenChange,
  onSearchChange,
  onSelect,
}: SearchPickerProps) {
  return (
    <Popover open={isOpen} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={isOpen}
          className="w-full justify-between font-normal"
        >
          {selected ? (
            <span className="truncate">{selected.label}</span>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          <ChevronsUpDownIcon className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={searchPlaceholder}
            value={search}
            onValueChange={onSearchChange}
          />
          <CommandList>
            <CommandEmpty>
              {isLoading ? (
                'Buscando…'
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <span>{emptyMessage}</span>
                  {emptyAction}
                </div>
              )}
            </CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.id}
                  value={option.id}
                  onSelect={() => {
                    onSelect(option);
                  }}
                >
                  <div className="flex flex-col">
                    <span>{option.label}</span>
                    {option.detail ? (
                      <span className="text-muted-foreground text-xs">{option.detail}</span>
                    ) : null}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
