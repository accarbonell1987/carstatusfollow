'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { BOARD_COLUMN_LIMIT, boardStatuses } from '../service-orders.constants';
import type { ServiceOrderStatus, ServiceOrderSummary } from '../service-orders.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';

export interface BoardColumn {
  status: ServiceOrderStatus;
  orders: ServiceOrderSummary[];
  /** Every order in this status, which can be more than the column shows. */
  total: number;
}

/** Open work grouped by status; moving a card reloads the board so both columns agree. */
export function useOrderBoard() {
  const { serviceOrders } = useDomainServices();
  const [columns, setColumns] = useState<BoardColumn[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const pages = await Promise.all(
        boardStatuses.map((status) =>
          serviceOrders.filter({ page: 1, pageSize: BOARD_COLUMN_LIMIT, status })
        )
      );
      setColumns(
        boardStatuses.map((status, index) => ({
          status,
          orders: pages[index]?.data ?? [],
          total: pages[index]?.total ?? 0,
        }))
      );
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [serviceOrders]);

  useEffect(() => {
    void load();
  }, [load]);

  const moveOrder = async (order: ServiceOrderSummary, status: ServiceOrderStatus) => {
    setMovingId(order.id);
    try {
      await serviceOrders.changeStatus(order.id, status);
      toast.success(`Orden #${String(order.number)} actualizada.`);
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setMovingId(null);
    }
  };

  return { columns, isLoading, loadError, movingId, moveOrder, reload: load };
}
