'use client';

import { Button } from '@core/ui';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';

export interface PaginationProps {
  /** Current page number (1-indexed) */
  page: number;
  /** Total number of pages */
  totalPages: number;
  /** Callback to go to previous page */
  onPrevious: () => void;
  /** Callback to go to next page */
  onNext: () => void;
  /**
   * How many rows this page shows and how many there are in all: the footer then reads
   * "Mostrando 6 de 148" and stays even with a single page.
   */
  shown?: number | undefined;
  total?: number | undefined;
  /** Additional class name */
  className?: string;
}

export function Pagination({
  page,
  totalPages,
  onPrevious,
  onNext,
  shown,
  total,
  className = '',
}: PaginationProps) {
  const hasCount = shown !== undefined && total !== undefined && total > 0;
  if (totalPages <= 1 && !hasCount) {
    return null;
  }

  return (
    <div className={`mt-4 flex items-center justify-between gap-2 ${className}`}>
      <p className="text-muted-foreground text-sm">
        {hasCount
          ? `Mostrando ${String(shown)} de ${String(total)}`
          : `Página ${String(page)} de ${String(totalPages)}`}
      </p>
      {totalPages > 1 ? (
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onPrevious}
            disabled={page <= 1}
            aria-label="Página anterior"
          >
            <ChevronLeftIcon />
            Anterior
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onNext}
            disabled={page >= totalPages}
            aria-label="Página siguiente"
          >
            Siguiente
            <ChevronRightIcon />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
