'use client';

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@core/ui';
import { CarIcon, ClipboardListIcon, UserIcon } from 'lucide-react';

import type { GlobalSearchResults } from '@/hooks/use-global-search';
import type { Customer, ServiceOrderSummary, Vehicle } from '@/types/entities';

interface GlobalSearchDialogProps {
  open: boolean;
  search: string;
  results: GlobalSearchResults;
  isLoading: boolean;
  isTooShort: boolean;
  onOpenChange: (open: boolean) => void;
  onSearchChange: (search: string) => void;
  onSelectOrder: (order: ServiceOrderSummary) => void;
  onSelectVehicle: (vehicle: Vehicle) => void;
  onSelectCustomer: (customer: Customer) => void;
}

const vehicleName = (vehicle: { make: string; model: string; plate: string | null }) =>
  `${vehicle.make} ${vehicle.model}${vehicle.plate ? ` · ${vehicle.plate}` : ''}`;

/** One box for the whole shop; matching happens on the API, so cmdk's own filter is off. */
export function GlobalSearchDialog({
  open,
  search,
  results,
  isLoading,
  isTooShort,
  onOpenChange,
  onSearchChange,
  onSelectOrder,
  onSelectVehicle,
  onSelectCustomer,
}: GlobalSearchDialogProps) {
  const hasResults =
    results.orders.length + results.vehicles.length + results.customers.length > 0;
  const emptyMessage = isTooShort
    ? 'Escribí una patente, un nombre o un número de orden.'
    : isLoading
      ? 'Buscando…'
      : 'No encontramos nada con ese dato.';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden p-0 sm:max-w-xl">
        <DialogTitle className="sr-only">Buscar en el taller</DialogTitle>
        <DialogDescription className="sr-only">
          Busca órdenes, vehículos y clientes a la vez.
        </DialogDescription>
        <Command shouldFilter={false}>
          <CommandInput
            value={search}
            onValueChange={onSearchChange}
            placeholder="Patente, cliente, vehículo o #orden"
          />
          <CommandList className="max-h-96">
            {hasResults ? null : <CommandEmpty>{emptyMessage}</CommandEmpty>}
            {results.orders.length > 0 ? (
              <CommandGroup heading="Órdenes">
                {results.orders.map((order) => (
                  <CommandItem
                    key={order.id}
                    value={`order-${order.id}`}
                    onSelect={() => {
                      onSelectOrder(order);
                    }}
                  >
                    <ClipboardListIcon />
                    <span className="font-mono">#{order.number}</span>
                    <span className="truncate">{vehicleName(order.vehicle)}</span>
                    <span className="text-muted-foreground ml-auto truncate text-xs">
                      {order.customer.name}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {results.vehicles.length > 0 ? (
              <CommandGroup heading="Vehículos">
                {results.vehicles.map((vehicle) => (
                  <CommandItem
                    key={vehicle.id}
                    value={`vehicle-${vehicle.id}`}
                    onSelect={() => {
                      onSelectVehicle(vehicle);
                    }}
                  >
                    <CarIcon />
                    <span className="truncate">{vehicleName(vehicle)}</span>
                    <span className="text-muted-foreground ml-auto truncate text-xs">
                      {vehicle.customer.name}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {results.customers.length > 0 ? (
              <CommandGroup heading="Clientes">
                {results.customers.map((customer) => (
                  <CommandItem
                    key={customer.id}
                    value={`customer-${customer.id}`}
                    onSelect={() => {
                      onSelectCustomer(customer);
                    }}
                  >
                    <UserIcon />
                    <span className="truncate">{customer.name}</span>
                    {customer.phone ? (
                      <span className="text-muted-foreground ml-auto text-xs">
                        {customer.phone}
                      </span>
                    ) : null}
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
