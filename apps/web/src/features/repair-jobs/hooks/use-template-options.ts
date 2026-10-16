'use client';

import { useEffect, useState } from 'react';

import { TEMPLATE_OPTION_LIMIT } from '../repair-jobs.constants';
import type { RepairTemplate } from '../repair-jobs.types';

import { useDomainServices } from '@/hooks/use-domain-services';

/** The shop's templates for the new-repair dialog, read each time it opens. */
export function useTemplateOptions(isOpen: boolean): RepairTemplate[] {
  const { repairTemplates } = useDomainServices();
  const [templates, setTemplates] = useState<RepairTemplate[]>([]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    let isCurrent = true;
    repairTemplates
      .filter({ page: 1, pageSize: TEMPLATE_OPTION_LIMIT })
      .then((page) => {
        if (isCurrent) {
          setTemplates(page.data);
        }
      })
      .catch(() => {
        // Without templates the dialog still opens a repair by hand.
        if (isCurrent) {
          setTemplates([]);
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [repairTemplates, isOpen]);

  return templates;
}
