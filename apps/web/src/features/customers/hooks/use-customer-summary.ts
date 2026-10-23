'use client';

import { useEffect, useState } from 'react';

import { UNREACHABLE_SHOWN } from '../customers.constants';

import { useDomainServices } from '@/hooks/use-domain-services';
import type { Customer } from '@/types/entities';

export interface CustomerSummary {
  total: number | null;
  /** Customers a status email reaches: an email and consent to notices. */
  getNotices: number | null;
  usePortal: number | null;
  /** The first customers with neither phone nor email, and how many there are. */
  unreachable: Customer[];
  unreachableTotal: number;
}

const UNKNOWN: CustomerSummary = {
  total: null,
  getNotices: null,
  usePortal: null,
  unreachable: [],
  unreachableTotal: 0,
};

/**
 * The counts the panel shows when no customer is picked. They are totals of the list's own
 * query with one row per page, so they never disagree with what the filters find.
 */
export function useCustomerSummary(refreshKey: number): CustomerSummary {
  const { customers } = useDomainServices();
  const [summary, setSummary] = useState<CustomerSummary>(UNKNOWN);

  useEffect(() => {
    let isCurrent = true;
    const count = (params: Record<string, string>) =>
      customers
        .filter({ page: 1, pageSize: 1, ...params })
        .then((page) => page.total)
        .catch(() => null);
    const load = async () => {
      const [total, noEmailNotices, noPortal, unreachable] = await Promise.all([
        count({}),
        count({ noEmailNotices: 'true' }),
        count({ noPortal: 'true' }),
        customers
          .filter({ page: 1, pageSize: UNREACHABLE_SHOWN, unreachable: 'true' })
          .catch(() => null),
      ]);
      if (isCurrent) {
        setSummary({
          total,
          getNotices: total === null || noEmailNotices === null ? null : total - noEmailNotices,
          usePortal: total === null || noPortal === null ? null : total - noPortal,
          unreachable: unreachable?.data ?? [],
          unreachableTotal: unreachable?.total ?? 0,
        });
      }
    };
    void load();
    return () => {
      isCurrent = false;
    };
  }, [customers, refreshKey]);

  return summary;
}
