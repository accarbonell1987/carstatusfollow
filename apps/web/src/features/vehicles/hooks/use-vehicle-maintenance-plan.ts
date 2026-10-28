'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import {
  emptyPlanForm,
  toLastDone,
  toPlanForm,
  toVehicleServiceSave,
  type PlanDialogMode,
  type PlanServiceFormData,
} from '../maintenance-plan';
import { PLAN_SERVICE_OPTIONS_LIMIT } from '../vehicles.constants';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage, todayCalendarDate } from '@/shared';
import type { ServiceType, VehiclePlan, VehiclePlanItem } from '@/types/entities';

interface PlanDialog {
  mode: PlanDialogMode;
  /** The row it edits; null when adding a service. */
  item: VehiclePlanItem | null;
}

/**
 * The maintenance plan of one vehicle, with the dialog that adds a service, changes its
 * interval or records its last time, and the confirmation that takes one off. Pass a null id
 * to load nothing, as without maintenance in the plan.
 */
export function useVehicleMaintenancePlan(vehicleId: string | null) {
  const { maintenance, serviceTypes } = useDomainServices();
  const [plan, setPlan] = useState<VehiclePlan | null>(null);
  const [isLoading, setIsLoading] = useState(vehicleId !== null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [serviceTypeOptions, setServiceTypeOptions] = useState<ServiceType[]>([]);
  const [dialog, setDialog] = useState<PlanDialog | null>(null);
  const [formData, setFormData] = useState<PlanServiceFormData>(() =>
    emptyPlanForm(todayCalendarDate(new Date()))
  );
  const [excluding, setExcluding] = useState<VehiclePlanItem | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    if (vehicleId === null) {
      setPlan(null);
      setIsLoading(false);
      return;
    }
    setLoadError(null);
    try {
      setPlan(await maintenance.getVehiclePlan(vehicleId));
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [maintenance, vehicleId]);

  useEffect(() => {
    void load();
  }, [load]);

  const openAdd = () => {
    setFormData(emptyPlanForm(todayCalendarDate(new Date())));
    setDialog({ mode: 'add', item: null });
    if (serviceTypeOptions.length === 0) {
      serviceTypes
        .filter({ page: 1, pageSize: PLAN_SERVICE_OPTIONS_LIMIT })
        .then((page) => {
          setServiceTypeOptions(page.data);
        })
        .catch((error: unknown) => {
          toast.error(getErrorMessage(error));
        });
    }
  };

  const openRow = (item: VehiclePlanItem, mode: Exclude<PlanDialogMode, 'add'>) => {
    setFormData(toPlanForm(item, todayCalendarDate(new Date())));
    setDialog({ mode, item });
  };

  const closeDialogs = () => {
    setDialog(null);
    setExcluding(null);
  };

  const run = async (action: () => Promise<VehiclePlan>, done: string) => {
    setIsSaving(true);
    try {
      setPlan(await action());
      toast.success(done);
      closeDialogs();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const save = () => {
    if (vehicleId === null || dialog === null) {
      return Promise.resolve();
    }
    const serviceTypeId = dialog.item?.serviceType.id ?? formData.serviceTypeId;
    if (dialog.mode === 'lastDone') {
      return run(
        () => maintenance.recordLastDone(vehicleId, serviceTypeId, toLastDone(formData)),
        'Última vez guardada.'
      );
    }
    return run(
      () =>
        maintenance.saveVehicleService(
          vehicleId,
          serviceTypeId,
          toVehicleServiceSave(formData, dialog.mode === 'add' ? 'add' : 'interval')
        ),
      dialog.mode === 'add' ? 'Service agregado al plan.' : 'Intervalo guardado.'
    );
  };

  const exclude = () =>
    vehicleId !== null && excluding
      ? run(
          () => maintenance.excludeVehicleService(vehicleId, excluding.serviceType.id),
          'Service quitado de este vehículo.'
        )
      : Promise.resolve();

  const restore = (serviceTypeId: string) =>
    vehicleId === null
      ? Promise.resolve()
      : run(
          () => maintenance.restoreVehicleService(vehicleId, serviceTypeId),
          'Service agregado de nuevo.'
        );

  return {
    plan,
    isLoading,
    loadError,
    serviceTypeOptions,
    dialog,
    formData,
    excluding,
    isSaving,
    setFormData,
    openAdd,
    openRow,
    openExclude: setExcluding,
    closeDialogs,
    save,
    exclude,
    restore,
  };
}
