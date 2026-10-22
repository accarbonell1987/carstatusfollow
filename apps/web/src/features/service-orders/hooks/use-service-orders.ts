'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

import { ALL_STATUSES, PAGE_SIZE } from '../service-orders.constants';
import {
  toDraftItemCreates,
  toServiceOrderCreate,
  type OpenOrderFormData,
  type OrderDraft,
  type ServiceOrderStatus,
} from '../service-orders.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useResourcePage } from '@/hooks/use-resource-page';
import { EMPTY_INTAKE_FORM, routes } from '@/shared';

export type PartyFilter = { vehicleId: string } | { customerId: string } | null;

function toPartyFilter(vehicleId: string | null, customerId: string | null): PartyFilter {
  if (vehicleId) {
    return { vehicleId };
  }
  return customerId ? { customerId } : null;
}

const EMPTY_OPEN_ORDER_FORM: OpenOrderFormData = {
  vehicle: null,
  odometerIn: '',
  complaint: '',
  intake: EMPTY_INTAKE_FORM,
  draft: null,
};

/** The order list, filtered by status, and the dialog that opens a new order. */
export function useServiceOrders() {
  const { serviceOrders } = useDomainServices();
  const router = useRouter();
  const [status, setStatus] = useState<ServiceOrderStatus | typeof ALL_STATUSES>(ALL_STATUSES);
  // A history link narrows the list to one vehicle or one customer.
  const searchParams = useSearchParams();
  const party = toPartyFilter(searchParams.get('vehicleId'), searchParams.get('customerId'));
  const filters = { ...party, ...(status === ALL_STATUSES ? {} : { status }) };

  /**
   * The order is open by now, so a failure here does not undo it: the person finishes by hand
   * on the order's page, and is told what is missing.
   */
  const addDraftExtras = async (orderId: string, draft: OrderDraft) => {
    let failures = 0;
    for (const item of toDraftItemCreates(draft)) {
      await serviceOrders.addItem(orderId, item).catch(() => (failures += 1));
    }
    for (const photo of draft.photos) {
      await serviceOrders.uploadPhoto(orderId, photo).catch(() => (failures += 1));
    }
    if (failures > 0) {
      toast.warning('La orden se abrió, pero faltaron algunos ítems o fotos. Sumalos en la orden.');
    }
  };

  const page = useResourcePage({
    service: serviceOrders,
    pageSize: PAGE_SIZE,
    emptyForm: EMPTY_OPEN_ORDER_FORM,
    toCreate: toServiceOrderCreate,
    create: async (form) => {
      const order = await serviceOrders.create(toServiceOrderCreate(form));
      if (form.draft) {
        await addDraftExtras(order.id, form.draft);
      }
      return order;
    },
    // Orders are edited on their own page; the list only opens them.
    toUpdate: () => ({}),
    toForm: () => EMPTY_OPEN_ORDER_FORM,
    filters: Object.keys(filters).length > 0 ? filters : undefined,
    onCreated: (order) => {
      router.push(routes.serviceOrder(order.id));
    },
    messages: {
      created: 'Orden abierta.',
      updated: 'Orden actualizada.',
      deleted: 'Orden borrada.',
    },
  });

  const changeStatusFilter = (next: ServiceOrderStatus | typeof ALL_STATUSES) => {
    setStatus(next);
    page.actions.setPage(1);
  };

  return { ...page, status, changeStatusFilter, party };
}
