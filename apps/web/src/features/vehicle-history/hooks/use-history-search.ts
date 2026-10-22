'use client';

import { useEffect, useMemo, useState } from 'react';

import { PAGE_SIZE, SEARCH_DELAY_MS } from '../vehicle-history.constants';
import {
  EMPTY_HISTORY_FILTERS,
  toVehicleFilters,
  type HistoryFiltersForm,
  type Vehicle,
} from '../vehicle-history.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';

/** Finds vehicles by plate, VIN or owner, narrowed by type, year, odometer and last visit. */
export function useHistorySearch() {
  const { vehicles } = useDomainServices();
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<HistoryFiltersForm>(EMPTY_HISTORY_FILTERS);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Vehicle[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  // Computed once per change of filters: "last month" is counted from when it was picked.
  const query = useMemo(() => toVehicleFilters(filters, new Date()), [filters]);

  useEffect(() => {
    let isCurrent = true;
    const timer = setTimeout(() => {
      setIsLoading(true);
      vehicles
        .filter({
          page,
          pageSize: PAGE_SIZE,
          ...(search.trim() ? { search: search.trim() } : {}),
          ...query,
        })
        .then((result) => {
          if (isCurrent) {
            setItems(result.data);
            setTotal(result.total);
            setLoadError(null);
          }
        })
        .catch((error: unknown) => {
          if (isCurrent) {
            setLoadError(getErrorMessage(error));
          }
        })
        .finally(() => {
          if (isCurrent) {
            setIsLoading(false);
          }
        });
    }, SEARCH_DELAY_MS);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [vehicles, page, search, query]);

  return {
    search,
    filters,
    page,
    items,
    total,
    pageSize: PAGE_SIZE,
    isLoading,
    loadError,
    setPage,
    setSearch: (next: string) => {
      setSearch(next);
      setPage(1);
    },
    setFilters: (next: HistoryFiltersForm) => {
      setFilters(next);
      setPage(1);
    },
    clearFilters: () => {
      setFilters(EMPTY_HISTORY_FILTERS);
      setPage(1);
    },
  };
}
