'use client';

import { useEffect, useState } from 'react';

import { useDomainServices } from './use-domain-services';
import { usePlan } from './use-plan';

import { toStageLinks, type RepairStageLink } from '@/shared';
import type { RepairJob } from '@/types/entities';

/**
 * How other screens point at repairs: the order page, the board and the vehicle page.
 * A failed read only hides the link; those screens work the same without it. A plan
 * without repairs has none to link, so nothing is asked.
 */

/** The repair stage this order belongs to, or null when it is a loose order. */
export function useOrderRepairStage(orderId: string): RepairStageLink | null {
  const { repairJobs } = useDomainServices();
  const { hasRepairs } = usePlan();
  const [link, setLink] = useState<RepairStageLink | null>(null);

  useEffect(() => {
    if (!hasRepairs) {
      return undefined;
    }
    let isCurrent = true;
    repairJobs
      .listBy({ serviceOrderId: orderId, pageSize: 1 })
      .then((page) => {
        if (isCurrent) {
          setLink(toStageLinks(page.data).get(orderId) ?? null);
        }
      })
      .catch(() => {
        // Without the link the order page still shows the whole order.
      });
    return () => {
      isCurrent = false;
    };
  }, [repairJobs, orderId, hasRepairs]);

  return link;
}

/** Up to this many open repairs are read for the board, far more than a shop runs at once. */
const OPEN_REPAIRS_READ = 100;

/** Every order that is a stage of an open repair, keyed by order id. */
export function useOpenRepairStageLinks(): ReadonlyMap<string, RepairStageLink> {
  const { repairJobs } = useDomainServices();
  const { hasRepairs } = usePlan();
  const [links, setLinks] = useState<ReadonlyMap<string, RepairStageLink>>(() => new Map());

  useEffect(() => {
    if (!hasRepairs) {
      return undefined;
    }
    let isCurrent = true;
    repairJobs
      .listBy({ status: 'open', pageSize: OPEN_REPAIRS_READ })
      .then((page) => {
        if (isCurrent) {
          setLinks(toStageLinks(page.data));
        }
      })
      .catch(() => {
        // The board works without the chips.
      });
    return () => {
      isCurrent = false;
    };
  }, [repairJobs, hasRepairs]);

  return links;
}

/** The most recent repairs of a vehicle. */
export function useVehicleRepairJobs(vehicleId: string, pageSize: number) {
  const { repairJobs } = useDomainServices();
  const { hasRepairs } = usePlan();
  const [jobs, setJobs] = useState<RepairJob[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(hasRepairs);

  useEffect(() => {
    if (!hasRepairs) {
      return undefined;
    }
    let isCurrent = true;
    repairJobs
      .listBy({ vehicleId, pageSize })
      .then((page) => {
        if (isCurrent) {
          setJobs(page.data);
          setTotal(page.total);
        }
      })
      .catch(() => {
        // The vehicle page still works; the card just stays empty.
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoading(false);
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [repairJobs, vehicleId, pageSize, hasRepairs]);

  return { jobs, total, isLoading };
}
