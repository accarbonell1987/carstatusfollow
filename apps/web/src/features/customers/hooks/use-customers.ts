'use client';

import { toCustomerFilterParams, type CustomerListFilters } from '../customer-list';
import { EMPTY_CUSTOMER_FORM, PAGE_SIZE } from '../customers.constants';
import { toCustomerCreate, toCustomerFormData, toCustomerUpdate } from '../customers.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useResourcePage } from '@/hooks/use-resource-page';

/** The customers list with its quick filters, and the dialogs that add, edit and delete. */
export function useCustomers(filters: CustomerListFilters) {
  const { customers } = useDomainServices();

  return useResourcePage({
    service: customers,
    pageSize: PAGE_SIZE,
    filters: toCustomerFilterParams(filters),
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
