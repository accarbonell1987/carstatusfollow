'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import type { RepairJob } from '../repair-jobs.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';
import type { RepairJobUpdate, RepairStageCreate, RepairStageUpdate } from '@/types/entities';

/** One repair and every change to it. Each call returns the whole repair, progress included. */
export function useRepairJob(id: string) {
  const { repairJobs } = useDomainServices();
  const [job, setJob] = useState<RepairJob | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setJob(await repairJobs.getById(id));
    } catch (error) {
      setLoadError(getErrorMessage(error));
    }
  }, [repairJobs, id]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Returns whether the change went through, so dialogs know when to close. */
  const run = async (change: () => Promise<RepairJob>, successMessage: string) => {
    setIsSaving(true);
    try {
      setJob(await change());
      toast.success(successMessage);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  /** Deleting leaves nothing to show; the page moves on when it returns true. */
  const remove = async () => {
    setIsSaving(true);
    try {
      await repairJobs.remove(id);
      toast.success('Reparación borrada.');
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  return {
    job,
    loadError,
    isSaving,
    remove,
    update: (changes: RepairJobUpdate, message = 'Reparación guardada.') =>
      run(() => repairJobs.update(id, changes), message),
    addStage: (stage: RepairStageCreate) =>
      run(() => repairJobs.addStage(id, stage), 'Etapa agregada.'),
    updateStage: (stageId: string, changes: RepairStageUpdate, message = 'Etapa guardada.') =>
      run(() => repairJobs.updateStage(id, stageId, changes), message),
    removeStage: (stageId: string) =>
      run(() => repairJobs.removeStage(id, stageId), 'Etapa borrada.'),
    reorderStages: (stageIds: string[]) =>
      run(() => repairJobs.reorderStages(id, stageIds), 'Orden de las etapas guardado.'),
    openStageOrder: (stageId: string, odometerIn: number | null) =>
      run(() => repairJobs.openStageOrder(id, stageId, odometerIn), 'Orden abierta para la etapa.'),
    linkStageOrder: (stageId: string, serviceOrderId: string) =>
      run(() => repairJobs.linkStageOrder(id, stageId, serviceOrderId), 'Orden vinculada.'),
    unlinkStageOrder: (stageId: string) =>
      run(() => repairJobs.unlinkStageOrder(id, stageId), 'Orden desvinculada.'),
  };
}
