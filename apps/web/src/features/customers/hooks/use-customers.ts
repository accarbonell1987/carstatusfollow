'use client';

import { EMPTY_CUSTOMER_FORM, PAGE_SIZE } from '../customers.constants';
import { toCustomerCreate, toCustomerFormData, toCustomerUpdate } from '../customers.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useResourcePage } from '@/hooks/use-resource-page';

export function useCustomers() {
  const { customers } = useDomainServices();

  return useResourcePage({
    service: customers,
    pageSize: PAGE_SIZE,
    emptyForm: EMPTY_CUSTOMER_FORM,
    toCreate: toCustomerCreate,
    toUpdate: toCustomerUpdate,
    toForm: toCustomerFormData,
    messages: {
      created: 'Cliente creado.',
      updated: 'Cliente actualizado.',
      deleted: 'Cliente borrado.',
    },
  });
}
