'use client';

import { useState } from 'react';
import { toast } from 'sonner';

import { toTemplateFromRepair, type RepairJob } from '../repair-jobs.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';

/** "Guardar como plantilla" on a repair: the dialog's name and the save itself. */
export function useSaveTemplate() {
  const { repairTemplates } = useDomainServices();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const save = async (job: RepairJob) => {
    setIsSaving(true);
    try {
      await repairTemplates.create(toTemplateFromRepair(job, name));
      toast.success('Plantilla guardada. Elegila al abrir la próxima reparación.');
      setIsOpen(false);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return {
    isOpen,
    name,
    isSaving,
    setName,
    open: (job: RepairJob) => {
      setName(job.title);
      setIsOpen(true);
    },
    close: () => {
      setIsOpen(false);
    },
    save,
  };
}
