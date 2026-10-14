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

import type { VehicleOwnerOption } from '../vehicles.types';

interface OwnerPickerProps {
  id: string;
  selected: VehicleOwnerOption | null;
  options: VehicleOwnerOption[];
  search: string;
  isOpen: boolean;
  isLoading: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSearchChange: (search: string) => void;
  onSelect: (owner: VehicleOwnerOption) => void;
}

/** Searchable customer list; filtering happens on the API, so cmdk's own filter is off. */
export function OwnerPicker({
  id,
  selected,
  options,
  search,
  isOpen,
  isLoading,
  onOpenChange,
  onSearchChange,
  onSelect,
}: OwnerPickerProps) {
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
            selected.name
          ) : (
            <span className="text-muted-foreground">Elegí un cliente</span>
          )}
          <ChevronsUpDownIcon className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Buscar por nombre o teléfono"
            value={search}
            onValueChange={onSearchChange}
          />
          <CommandList>
            <CommandEmpty>{isLoading ? 'Buscando…' : 'No hay clientes con ese dato.'}</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.id}
                  value={option.id}
                  onSelect={() => {
                    onSelect(option);
                  }}
                >
                  {option.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
