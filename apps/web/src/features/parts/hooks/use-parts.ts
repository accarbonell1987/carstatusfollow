'use client';

import { EMPTY_PART_FORM, PAGE_SIZE } from '../parts.constants';
import { toPartCreate, toPartFormData, toPartUpdate } from '../parts.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useResourcePage } from '@/hooks/use-resource-page';

export function useParts() {
  const { parts } = useDomainServices();

  return useResourcePage({
    service: parts,
    pageSize: PAGE_SIZE,
    emptyForm: EMPTY_PART_FORM,
    toCreate: toPartCreate,
    toUpdate: toPartUpdate,
    toForm: toPartFormData,
    messages: {
      created: 'Repuesto creado.',
      updated: 'Repuesto actualizado.',
      deleted: 'Repuesto borrado.',
    },
  });
}
