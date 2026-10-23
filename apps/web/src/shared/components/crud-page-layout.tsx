'use client';

import { Button } from '@core/ui';
import { PlusIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export interface CrudPageLayoutProps {
  /** Icon component to display in the header */
  icon: ReactNode;
  /** Page title */
  title: string;
  /** Page description */
  description: string;
  /** Total count of items, shown next to the title */
  total: number;
  /** What the items are, read with the count by screen readers (e.g., "vehículos") */
  countLabel: string;
  /** Label for the create button */
  createLabel: string;
  /** Callback when create button is clicked; without it the button is hidden */
  onCreateClick?: (() => void) | undefined;
  /** Search input component */
  searchInput: ReactNode;
  /** Main content (table) */
  children: ReactNode;
  /** Pagination component */
  pagination?: ReactNode;
  /** Error message to display */
  error?: string | null;
  /** Callback to clear error */
  onClearError?: () => void;
  /** Additional action buttons in the header */
  headerActions?: ReactNode;
  /**
   * A side panel next to the list on wide screens: a summary, or the picked row's card. It
   * decides on its own how it shows on a phone.
   */
  aside?: ReactNode;
  /** The list draws its own rows (cards, a photo grid) instead of sitting in a bordered box. */
  isBare?: boolean | undefined;
}

export function CrudPageLayout({
  icon,
  title,
  description,
  total,
  countLabel,
  createLabel,
  onCreateClick,
  searchInput,
  children,
  pagination,
  error,
  onClearError,
  headerActions,
  aside,
  isBare = false,
}: CrudPageLayoutProps) {
  const list = (
    <div className="flex min-w-0 flex-col">
      <div className={isBare ? undefined : 'rounded-lg border'}>{children}</div>
      {pagination}
    </div>
  );

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Error Banner */}
      {error && (
        <div className="bg-destructive/10 text-destructive mb-4 flex items-center justify-between rounded-lg px-4 py-3">
          <span>{error}</span>
          {onClearError && (
            <Button variant="ghost" size="sm" onClick={onClearError}>
              Cerrar
            </Button>
          )}
        </div>
      )}

      {/* Header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="text-primary h-8 w-8">{icon}</div>
          <div>
            <h1 className="flex items-baseline gap-2 text-2xl font-bold tracking-tight sm:text-3xl">
              {title}
              <span
                className="text-muted-foreground text-sm font-medium tracking-normal"
                aria-label={`${String(total)} ${countLabel}`}
              >
                {total}
              </span>
            </h1>
            <p className="text-muted-foreground text-sm">{description}</p>
          </div>
        </div>
        {/* On a phone the actions take the full width, the create button on top. */}
        <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
          {headerActions}
          {onCreateClick ? (
            <Button onClick={onCreateClick}>
              <PlusIcon />
              {createLabel}
            </Button>
          ) : null}
        </div>
      </div>

      {/* Search and filters, in one row while they fit */}
      <div className="mb-4 flex flex-wrap items-center gap-2">{searchInput}</div>

      {aside ? (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
          {list}
          <aside className="lg:sticky lg:top-20">{aside}</aside>
        </div>
      ) : (
        list
      )}
    </div>
  );
}
