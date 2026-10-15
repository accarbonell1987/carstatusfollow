'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { DUE_PAGE_SIZE } from '../maintenance.constants';
import type { MaintenanceDue, MaintenanceDueView } from '../maintenance.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';

/** One tab of reminders at a time; every action reloads it so the lists stay in step. */
export function useMaintenanceDue() {
  const { maintenance } = useDomainServices();
  const [view, setView] = useState<MaintenanceDueView>('attention');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<MaintenanceDue[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await maintenance.listDue({ view, page, pageSize: DUE_PAGE_SIZE });
      setItems(result.data);
      setTotal(result.total);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [maintenance, view, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const changeView = (next: MaintenanceDueView) => {
    setView(next);
    setPage(1);
  };

  const act = async (due: MaintenanceDue, action: () => Promise<unknown>, done: string) => {
    setBusyId(due.id);
    try {
      await action();
      toast.success(done);
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const snooze = (due: MaintenanceDue, until: string) =>
    act(due, () => maintenance.snooze(due.id, until), 'Recordatorio pospuesto.');

  const wake = (due: MaintenanceDue) =>
    act(due, () => maintenance.snooze(due.id, null), 'Recordatorio de vuelta en la lista.');

  const dismiss = (due: MaintenanceDue) =>
    act(due, () => maintenance.dismiss(due.id), 'Recordatorio descartado.');

  const totalPages = Math.max(1, Math.ceil(total / DUE_PAGE_SIZE));

  return {
    view,
    items,
    total,
    page,
    totalPages,
    isLoading,
    loadError,
    busyId,
    changeView,
    nextPage: () => {
      setPage((current) => Math.min(current + 1, totalPages));
    },
    previousPage: () => {
      setPage((current) => Math.max(current - 1, 1));
    },
    snooze,
    wake,
    dismiss,
    reload: load,
  };
}
