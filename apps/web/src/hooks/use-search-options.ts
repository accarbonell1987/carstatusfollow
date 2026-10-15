'use client';

import { useDebouncedValue } from '@core/core/react';
import type { FilterParams, PaginatedResponse } from '@core/core/services';
import { useEffect, useState } from 'react';

import type { SearchOption } from '@/shared/components';

const OPTION_LIMIT = 10;

interface SearchableService<T> {
  filter: (params: FilterParams) => Promise<PaginatedResponse<T>>;
}

/** What matches the text typed in a SearchPicker, fetched only while the picker is open. */
export function useSearchOptions<T>(
  service: SearchableService<T>,
  toOption: (item: T) => SearchOption,
  isOpen: boolean
) {
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const debouncedSearch = useDebouncedValue(search, 250);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    let isCurrent = true;

    const loadOptions = async () => {
      setIsLoading(true);
      try {
        const page = await service.filter({
          page: 1,
          pageSize: OPTION_LIMIT,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        });
        if (isCurrent) {
          setItems(page.data);
        }
      } catch {
        if (isCurrent) {
          setItems([]);
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    void loadOptions();

    return () => {
      isCurrent = false;
    };
  }, [service, debouncedSearch, isOpen]);

  // While the typed text waits for the debounce, the old list would answer a different
  // question: show the picker as searching instead.
  const isPending = search !== debouncedSearch;
  return {
    search,
    setSearch,
    items,
    options: isPending ? [] : items.map(toOption),
    isLoading: isLoading || isPending,
  };
}
