'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { ALL_STATUSES, PAGE_SIZE } from '../service-orders.constants';
import {
  toServiceOrderCreate,
  type OpenOrderFormData,
  type ServiceOrderStatus,
} from '../service-orders.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useResourcePage } from '@/hooks/use-resource-page';
import { routes } from '@/shared';

const EMPTY_OPEN_ORDER_FORM: OpenOrderFormData = { vehicle: null, odometerIn: '', complaint: '' };

/** The order list, filtered by status, and the dialog that opens a new order. */
export function useServiceOrders() {
  const { serviceOrders } = useDomainServices();
  const router = useRouter();
  const [status, setStatus] = useState<ServiceOrderStatus | typeof ALL_STATUSES>(ALL_STATUSES);

  const page = useResourcePage({
    service: serviceOrders,
    pageSize: PAGE_SIZE,
    emptyForm: EMPTY_OPEN_ORDER_FORM,
    toCreate: toServiceOrderCreate,
    // Orders are edited on their own page; the list only opens them.
    toUpdate: () => ({}),
    toForm: () => EMPTY_OPEN_ORDER_FORM,
    filters: status === ALL_STATUSES ? undefined : { status },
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

  return { ...page, status, changeStatusFilter };
}
