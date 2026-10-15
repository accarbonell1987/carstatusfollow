'use client';

import { useCrudPage } from '@core/core/react';
import type { CrudService, FilterParams } from '@core/core/services';
import { useMemo, useState } from 'react';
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
  /** Fixed list filters on top of page and search, such as a status. */
  filters?: FilterParams | undefined;
  /**
   * Creates the item instead of `service.create`, for a resource registered some other way:
   * vehicles go together with their photos.
   */
  create?: ((form: TFormData) => Promise<T>) | undefined;
  /** Runs after a create succeeds, for example to open what was created. */
  onCreated?: ((item: T) => void) | undefined;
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
  filters,
  create,
  onCreated,
}: UseResourcePageOptions<T, TFormData, TCreate, TUpdate>) {
  const filterKey = JSON.stringify(filters ?? {});
  // useCrudPage only sends page and search; a service whose filter() adds the fixed filters
  // gets them through, and a new instance per filter set makes it fetch again.
  const listService = useMemo(() => {
    if (!filters) {
      return service;
    }
    const filtered = Object.create(service) as CrudService<T, TCreate, TUpdate>;
    filtered.filter = (params) => service.filter({ ...params, ...filters });
    return filtered;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- filterKey stands for filters
  }, [service, filterKey]);
  const crud = useCrudPage<T, TFormData, TCreate, TUpdate>(
    { service: listService, pageSize },
    emptyForm
  );
  const [isSaving, setIsSaving] = useState(false);

  const runChange = async <R>(
    change: () => Promise<R>,
    successMessage: string,
    onDone?: (result: R) => void
  ) => {
    setIsSaving(true);
    try {
      const result = await change();
      toast.success(successMessage);
      onDone?.(result);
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
      await runChange(
        () => (create ? create(formData) : service.create(toCreate(formData))),
        messages.created,
        onCreated
      );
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
