'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import type { ServiceOrderItemKind } from '../service-orders.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import {
  EMPTY_PART_FORM,
  EMPTY_SERVICE_TYPE_FORM,
  formatMoney,
  getErrorMessage,
  toPartCreate,
  toServiceTypeCreate,
  type PartFormData,
  type ServiceTypeFormData,
} from '@/shared';
import type { SearchOption } from '@/shared/components';

/** What the item dialog gets back: the new entry as a picker option, with its price. */
export interface CreatedCatalogEntry {
  option: SearchOption;
  price: number;
}

/**
 * Creates a labor service or a part from the order's "add item" dialog, so a missing catalog
 * entry does not send anyone away from the order. The new entry is handed back to be picked.
 */
export function useNewCatalogEntry(
  currency: string,
  onCreated: (entry: CreatedCatalogEntry) => void
) {
  const { serviceTypes, parts } = useDomainServices();
  const [kind, setKind] = useState<ServiceOrderItemKind | null>(null);
  const [partForm, setPartForm] = useState<PartFormData>(EMPTY_PART_FORM);
  const [serviceTypeForm, setServiceTypeForm] =
    useState<ServiceTypeFormData>(EMPTY_SERVICE_TYPE_FORM);
  const [isSaving, setIsSaving] = useState(false);

  /** Opens the form for this kind, with the name the search did not find already typed. */
  const open = (itemKind: ServiceOrderItemKind, name: string) => {
    setPartForm({ ...EMPTY_PART_FORM, name });
    setServiceTypeForm({ ...EMPTY_SERVICE_TYPE_FORM, name });
    setKind(itemKind);
  };

  const close = () => {
    setKind(null);
  };

  const createEntry = async (): Promise<CreatedCatalogEntry> => {
    if (kind === 'part') {
      const part = await parts.create(toPartCreate(partForm));
      return {
        option: {
          id: part.id,
          label: part.name,
          detail: [part.sku, part.brand, formatMoney(part.unitPrice, currency)]
            .filter(Boolean)
            .join(' · '),
        },
        price: part.unitPrice,
      };
    }
    const serviceType = await serviceTypes.create(toServiceTypeCreate(serviceTypeForm));
    return {
      option: {
        id: serviceType.id,
        label: serviceType.name,
        detail: formatMoney(serviceType.defaultLaborPrice, currency),
      },
      price: serviceType.defaultLaborPrice,
    };
  };

  const save = async () => {
    setIsSaving(true);
    try {
      const created = await createEntry();
      toast.success(kind === 'part' ? 'Repuesto creado.' : 'Servicio creado.');
      setKind(null);
      onCreated(created);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return {
    kind,
    partForm,
    setPartForm,
    serviceTypeForm,
    setServiceTypeForm,
    isSaving,
    open,
    close,
    save,
  };
}
