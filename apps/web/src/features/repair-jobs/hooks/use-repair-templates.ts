'use client';

import { TEMPLATE_PAGE_SIZE } from '../repair-jobs.constants';
import {
  EMPTY_TEMPLATE_FORM,
  toRepairTemplateCreate,
  toTemplateFormData,
} from '../repair-jobs.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useResourcePage } from '@/hooks/use-resource-page';

/** The templates page: list, search and the dialogs that keep them. */
export function useRepairTemplates() {
  const { repairTemplates } = useDomainServices();

  return useResourcePage({
    service: repairTemplates,
    pageSize: TEMPLATE_PAGE_SIZE,
    emptyForm: EMPTY_TEMPLATE_FORM,
    toCreate: toRepairTemplateCreate,
    // The whole form goes on update too: the stages replace the template's list.
    toUpdate: toRepairTemplateCreate,
    toForm: toTemplateFormData,
    messages: {
      created: 'Plantilla guardada.',
      updated: 'Plantilla actualizada.',
      deleted: 'Plantilla borrada.',
    },
  });
}
