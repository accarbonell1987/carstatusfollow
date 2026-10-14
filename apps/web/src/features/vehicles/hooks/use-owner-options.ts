'use client';

import { useDebouncedValue } from '@core/core/react';
import { useEffect, useState } from 'react';

import type { VehicleOwnerOption } from '../vehicles.types';

import { useDomainServices } from '@/hooks/use-domain-services';

const OPTION_LIMIT = 10;

/** Customers matching what was typed in the owner picker, fetched only while it is open. */
export function useOwnerOptions(isOpen: boolean) {
  const { customers } = useDomainServices();
  const [search, setSearch] = useState('');
  const [options, setOptions] = useState<VehicleOwnerOption[]>([]);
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
        const page = await customers.filter({
          page: 1,
          pageSize: OPTION_LIMIT,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        });
        if (isCurrent) {
          setOptions(page.data.map(({ id, name }) => ({ id, name })));
        }
      } catch {
        if (isCurrent) {
          setOptions([]);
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
  }, [customers, debouncedSearch, isOpen]);

  return { search, setSearch, options, isLoading };
}
