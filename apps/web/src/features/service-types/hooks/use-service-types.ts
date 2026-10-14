'use client';

import { EMPTY_SERVICE_TYPE_FORM, PAGE_SIZE } from '../service-types.constants';
import {
  toServiceTypeCreate,
  toServiceTypeFormData,
  toServiceTypeUpdate,
} from '../service-types.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useResourcePage } from '@/hooks/use-resource-page';

export function useServiceTypes() {
  const { serviceTypes } = useDomainServices();

  return useResourcePage({
    service: serviceTypes,
    pageSize: PAGE_SIZE,
    emptyForm: EMPTY_SERVICE_TYPE_FORM,
    toCreate: toServiceTypeCreate,
    toUpdate: toServiceTypeUpdate,
    toForm: toServiceTypeFormData,
    messages: {
      created: 'Servicio creado.',
      updated: 'Servicio actualizado.',
      deleted: 'Servicio borrado.',
    },
  });
}
