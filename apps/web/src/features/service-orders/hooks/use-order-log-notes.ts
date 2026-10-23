'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';
import type { OrderLogNote } from '@/types/entities';

/** The notes people left in an order's log: add, edit and delete them. */
export function useOrderLogNotes(orderId: string) {
  const { serviceOrders } = useDomainServices();
  const [notes, setNotes] = useState<OrderLogNote[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setNotes(await serviceOrders.listLogNotes(orderId));
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }, [serviceOrders, orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Runs a change and reports whether it went through, so the editor knows to close. */
  const run = async (change: () => Promise<void>): Promise<boolean> => {
    setIsSaving(true);
    try {
      await change();
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const add = (text: string) =>
    run(async () => {
      const note = await serviceOrders.addLogNote(orderId, text);
      setNotes((current) => [...current, note]);
    });

  const edit = (noteId: string, text: string) =>
    run(async () => {
      const note = await serviceOrders.editLogNote(orderId, noteId, text);
      setNotes((current) => current.map((each) => (each.id === noteId ? note : each)));
    });

  const remove = (noteId: string) =>
    run(async () => {
      await serviceOrders.removeLogNote(orderId, noteId);
      setNotes((current) => current.filter((each) => each.id !== noteId));
    });

  return { notes, isSaving, add, edit, remove };
}
