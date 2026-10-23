import { Button, cn } from '@core/ui';
import { CarIcon, LinkIcon, MessageCircleIcon } from 'lucide-react';

import { describeCustomerKind, describeReach } from '../customer-list';
import type { Customer } from '../customers.types';

import { CustomerAvatar } from './customer-avatar';

import { analytics } from '@/lib/analytics';
import { hasWhatsAppNumber, whatsAppLink } from '@/shared';
import {
  ListEmptyState,
  RowActionsMenu,
  StatusBadge,
  type DataTableRowAction,
} from '@/shared/components';

interface CustomerRowsProps {
  customers: Customer[];
  selectedId: string | null;
  onSelect: (customer: Customer) => void;
  /** The ⋯ menu of each customer: edit, their orders, delete. */
  getMenuActions: (customer: Customer) => DataTableRowAction[];
  /** Opens the portal link to copy or send; without it the button is not offered. */
  onSharePortal?: ((customer: Customer) => void) | undefined;
  /** The WhatsApp greeting of a row. */
  greetingFor: (customer: Customer) => string;
  isLoading: boolean;
  isFiltered: boolean;
}

/** One line per customer: who they are, how to reach them, their vehicles and notices. */
export function CustomerRows({
  customers,
  selectedId,
  onSelect,
  getMenuActions,
  onSharePortal,
  greetingFor,
  isLoading,
  isFiltered,
}: CustomerRowsProps) {
  if (customers.length === 0) {
    if (isLoading) {
      return <p className="text-muted-foreground py-8 text-center text-sm">Buscando…</p>;
    }
    return (
      <ListEmptyState
        isFiltered={isFiltered}
        illustration="customers"
        title="Todavía no hay clientes"
        description="Cargá el primero con Nuevo cliente, o al abrir una orden."
      />
    );
  }

  return (
    <ul className="flex flex-col gap-2" aria-label="Clientes">
      {customers.map((customer) => {
        const reach = describeReach(customer);
        const isSelected = customer.id === selectedId;
        return (
          <li
            key={customer.id}
            className={cn(
              'bg-card flex items-center gap-2 rounded-lg border pr-2 transition-colors',
              isSelected ? 'border-primary ring-ring/20 ring-2' : 'hover:bg-muted/50'
            )}
          >
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                onSelect(customer);
              }}
              className="focus-visible:ring-ring grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-l-lg p-3 text-left outline-none focus-visible:ring-2 sm:grid-cols-[auto_minmax(0,1.2fr)_minmax(0,1fr)_auto_auto]"
            >
              <CustomerAvatar name={customer.name} kind={customer.kind} />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate font-medium">{customer.name}</span>
                <span className="text-muted-foreground truncate text-xs">
                  {describeCustomerKind(customer)}
                </span>
                <span className="flex flex-wrap gap-1 sm:hidden">
                  <StatusBadge tone={reach.tone}>{reach.label}</StatusBadge>
                  {customer.activity.ordersInShop > 0 ? (
                    <StatusBadge tone="info">En el taller</StatusBadge>
                  ) : null}
                </span>
              </span>
              <span className="hidden min-w-0 flex-col gap-0.5 text-sm sm:flex">
                <span className="truncate">{customer.phone ?? 'Sin teléfono'}</span>
                <span className="text-muted-foreground truncate text-xs">
                  {customer.email ?? 'Sin email'}
                </span>
              </span>
              <span
                className="text-muted-foreground hidden items-center gap-1 text-sm sm:flex"
                title="Vehículos"
              >
                <CarIcon className="size-4" />
                {customer.vehicleCount}
              </span>
              <span className="hidden flex-col items-start gap-1 sm:flex">
                <StatusBadge tone={reach.tone}>{reach.label}</StatusBadge>
                {customer.activity.ordersInShop > 0 ? (
                  <StatusBadge tone="info">En el taller</StatusBadge>
                ) : null}
              </span>
            </button>
            <span className="flex shrink-0 items-center gap-1">
              {hasWhatsAppNumber(customer.phone) ? (
                <Button variant="ghost-success" size="icon-sm" asChild>
                  <a
                    href={whatsAppLink(customer.phone, greetingFor(customer))}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`WhatsApp · ${customer.name}`}
                    title="WhatsApp"
                    onClick={() => {
                      analytics.track('whatsapp_opened');
                    }}
                  >
                    <MessageCircleIcon />
                  </a>
                </Button>
              ) : null}
              {onSharePortal ? (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="hidden sm:inline-flex"
                  aria-label={`Link del portal · ${customer.name}`}
                  title="Link del portal"
                  onClick={() => {
                    onSharePortal(customer);
                  }}
                >
                  <LinkIcon />
                </Button>
              ) : null}
              <RowActionsMenu actions={getMenuActions(customer)} rowLabel={customer.name} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}
