'use client';

import { useState } from 'react';

import {
  formatDecimalInput,
  toItemFormData,
  type ItemFormData,
  type ServiceOrderItem,
  type ServiceOrderItemKind,
} from '../service-orders.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useSearchOptions } from '@/hooks/use-search-options';
import { formatMoney } from '@/shared';
import type { SearchOption } from '@/shared/components';
import type { Part, ServiceType } from '@/types/entities';

const EMPTY_ITEM_FORM: ItemFormData = {
  kind: 'labor',
  catalogEntry: null,
  description: '',
  quantity: '1',
  unitPrice: '',
};

/** State of the add/edit item dialog, including the catalog picker for the chosen kind. */
export function useItemDialog(currency: string) {
  const { serviceTypes, parts } = useDomainServices();
  const [isOpen, setIsOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ServiceOrderItem | null>(null);
  const [form, setForm] = useState<ItemFormData>(EMPTY_ITEM_FORM);
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const serviceTypeOptions = useSearchOptions(
    serviceTypes,
    (serviceType: ServiceType) => ({
      id: serviceType.id,
      label: serviceType.name,
      detail: formatMoney(serviceType.defaultLaborPrice, currency),
    }),
    isPickerOpen && form.kind === 'labor'
  );
  const partOptions = useSearchOptions(
    parts,
    (part: Part) => ({
      id: part.id,
      label: part.name,
      detail: [part.sku, part.brand, formatMoney(part.unitPrice, currency)]
        .filter(Boolean)
        .join(' · '),
    }),
    isPickerOpen && form.kind === 'part'
  );
  const catalog = form.kind === 'labor' ? serviceTypeOptions : partOptions;

  /** Picking from the catalog fills in name and price; both stay editable. */
  const selectCatalogEntry = (option: SearchOption) => {
    const price =
      form.kind === 'labor'
        ? serviceTypeOptions.items.find((entry) => entry.id === option.id)?.defaultLaborPrice
        : partOptions.items.find((entry) => entry.id === option.id)?.unitPrice;
    setForm({
      ...form,
      catalogEntry: option,
      description: option.label,
      unitPrice: price === undefined ? form.unitPrice : formatDecimalInput(price),
    });
    setIsPickerOpen(false);
  };

  /**
   * An entry created from this dialog is picked as if it had been searched: it fills in name
   * and price and keeps the quantity typed so far.
   */
  const selectCreatedEntry = (option: SearchOption, price: number) => {
    setForm((current) => ({
      ...current,
      catalogEntry: option,
      description: option.label,
      unitPrice: formatDecimalInput(price),
    }));
    setIsPickerOpen(false);
  };

  return {
    isOpen,
    isEditing: editingItem !== null,
    editingItem,
    form,
    setForm,
    setKind: (kind: ServiceOrderItemKind) => {
      setForm({ ...EMPTY_ITEM_FORM, kind });
    },
    picker: {
      isOpen: isPickerOpen,
      setIsOpen: setIsPickerOpen,
      search: catalog.search,
      setSearch: catalog.setSearch,
      options: catalog.options,
      isLoading: catalog.isLoading,
      select: selectCatalogEntry,
      selectCreated: selectCreatedEntry,
    },
    openAdd: () => {
      setEditingItem(null);
      setForm(EMPTY_ITEM_FORM);
      setIsOpen(true);
    },
    openEdit: (item: ServiceOrderItem) => {
      setEditingItem(item);
      setForm(toItemFormData(item));
      setIsOpen(true);
    },
    close: () => {
      setIsOpen(false);
    },
  };
}
