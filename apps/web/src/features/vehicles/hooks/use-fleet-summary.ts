'use client';

import { useEffect, useState } from 'react';

import { CALL_LIST_SHOWN } from '../vehicles.constants';

import { useDomainServices } from '@/hooks/use-domain-services';
import { usePlan } from '@/hooks/use-plan';
import type { MaintenanceDue } from '@/types/entities';

export interface FleetSummary {
  total: number | null;
  inShop: number | null;
  /** null without maintenance in the plan, or while loading. */
  serviceDue: number | null;
  /** The first reminders of the call list, most urgent first. */
  callList: MaintenanceDue[];
}

const UNKNOWN: FleetSummary = { total: null, inShop: null, serviceDue: null, callList: [] };

/**
 * The counts the panel shows when no vehicle is picked. They are totals of the list's own
 * query with one row per page, so they never disagree with what the filters find.
 */
export function useFleetSummary(refreshKey: number): FleetSummary {
  const { vehicles, maintenance } = useDomainServices();
  const { hasMaintenance } = usePlan();
  const [summary, setSummary] = useState<FleetSummary>(UNKNOWN);

  useEffect(() => {
    let isCurrent = true;
    const count = (params: Record<string, string>) =>
      vehicles
        .filter({ page: 1, pageSize: 1, ...params })
        .then((page) => page.total)
        .catch(() => null);
    const load = async () => {
      const [total, inShop, serviceDue, callList] = await Promise.all([
        count({}),
        count({ inShop: 'true' }),
        hasMaintenance ? count({ serviceDue: 'true' }) : Promise.resolve(null),
        hasMaintenance
          ? maintenance
              .listDue({ view: 'attention', page: 1, pageSize: CALL_LIST_SHOWN })
              .then((page) => page.data)
              .catch(() => [])
          : Promise.resolve([]),
      ]);
      if (isCurrent) {
        setSummary({ total, inShop, serviceDue, callList });
      }
    };
    void load();
    return () => {
      isCurrent = false;
    };
  }, [vehicles, maintenance, hasMaintenance, refreshKey]);

  return summary;
}
