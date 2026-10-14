'use client';

import { useCrudPage } from '@core/core/react';
import type { CrudService } from '@core/core/services';
import { useState } from 'react';
import { toast } from 'sonner';

import { getErrorMessage } from '@/shared';

interface UseResourcePageOptions<T extends { id: string }, TFormData, TCreate, TUpdate> {
  service: CrudService<T, TCreate, TUpdate>;
  pageSize: number;
  emptyForm: TFormData;
  toCreate: (form: TFormData) => TCreate;
  toUpdate: (form: TFormData) => TUpdate;
  toForm: (item: T) => TFormData;
  /** Toasts shown after each successful change. */
  messages: { created: string; updated: string; deleted: string };
}

/**
 * List, search, paging and dialog state from `useCrudPage`, with the writes done here so a
 * failure shows the API's error in Spanish (by code) instead of the HTTP status text.
 */
export function useResourcePage<T extends { id: string }, TFormData, TCreate, TUpdate>({
  service,
  pageSize,
  emptyForm,
  toCreate,
  toUpdate,
  toForm,
  messages,
}: UseResourcePageOptions<T, TFormData, TCreate, TUpdate>) {
  const crud = useCrudPage<T, TFormData, TCreate, TUpdate>({ service, pageSize }, emptyForm);
  const [isSaving, setIsSaving] = useState(false);

  const runChange = async (change: () => Promise<unknown>, successMessage: string) => {
    setIsSaving(true);
    try {
      await change();
      toast.success(successMessage);
      crud.actions.closeDialogs();
      await crud.actions.refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const save = async () => {
    const { selectedItem, formData } = crud.state;
    if (selectedItem) {
      await runChange(() => service.update(selectedItem.id, toUpdate(formData)), messages.updated);
    } else {
      await runChange(() => service.create(toCreate(formData)), messages.created);
    }
  };

  const remove = async () => {
    const { selectedItem } = crud.state;
    if (selectedItem) {
      await runChange(() => service.remove(selectedItem.id), messages.deleted);
    }
  };

  const openEdit = (item: T) => {
    crud.actions.openEdit(item, toForm(item));
  };

  // useCrudPage keeps the raw HTTP status text; the person gets one plain sentence instead.
  const loadError = crud.state.error
    ? 'No pudimos cargar la lista. Probá de nuevo en un momento.'
    : null;

  return {
    state: crud.state,
    loadError,
    actions: { ...crud.actions, openEdit },
    save,
    remove,
    isSaving,
  };
}
