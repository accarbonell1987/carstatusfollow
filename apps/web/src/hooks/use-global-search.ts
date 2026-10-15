'use client';

import { useDebouncedValue } from '@core/core/react';
import { useEffect, useState } from 'react';

import { useDomainServices } from './use-domain-services';

import type { Customer, ServiceOrderSummary, Vehicle } from '@/types/entities';

const RESULTS_PER_GROUP = 5;
/** One or two letters match half the shop; wait for something a person would search by. */
export const MIN_SEARCH_LENGTH = 2;

export interface GlobalSearchResults {
  orders: ServiceOrderSummary[];
  vehicles: Vehicle[];
  customers: Customer[];
}

const NO_RESULTS: GlobalSearchResults = { orders: [], vehicles: [], customers: [] };

/** Orders, vehicles and customers matching one text, searched together while the box is open. */
export function useGlobalSearch(isOpen: boolean) {
  const { serviceOrders, vehicles, customers } = useDomainServices();
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<GlobalSearchResults>(NO_RESULTS);
  const [isLoading, setIsLoading] = useState(false);
  const debouncedSearch = useDebouncedValue(search.trim(), 250);

  useEffect(() => {
    if (!isOpen || debouncedSearch.length < MIN_SEARCH_LENGTH) {
      setResults(NO_RESULTS);
      setIsLoading(false);
      return;
    }
    let isCurrent = true;
    const params = { page: 1, pageSize: RESULTS_PER_GROUP, search: debouncedSearch };

    const loadResults = async () => {
      setIsLoading(true);
      // One group failing should not hide the other two.
      const [orderPage, vehiclePage, customerPage] = await Promise.allSettled([
        serviceOrders.filter(params),
        vehicles.filter(params),
        customers.filter(params),
      ]);
      if (!isCurrent) {
        return;
      }
      setResults({
        orders: orderPage.status === 'fulfilled' ? orderPage.value.data : [],
        vehicles: vehiclePage.status === 'fulfilled' ? vehiclePage.value.data : [],
        customers: customerPage.status === 'fulfilled' ? customerPage.value.data : [],
      });
      setIsLoading(false);
    };

    void loadResults();

    return () => {
      isCurrent = false;
    };
  }, [serviceOrders, vehicles, customers, debouncedSearch, isOpen]);

  // Closing starts the next search from a blank box.
  useEffect(() => {
    if (!isOpen) {
      setSearch('');
    }
  }, [isOpen]);

  const isPending = search.trim() !== debouncedSearch;
  return {
    search,
    setSearch,
    results: isPending ? NO_RESULTS : results,
    isLoading: isLoading || (isPending && search.trim().length >= MIN_SEARCH_LENGTH),
    isTooShort: search.trim().length < MIN_SEARCH_LENGTH,
  };
}
