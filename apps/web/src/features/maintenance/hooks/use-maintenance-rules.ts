'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { EMPTY_RULE_FORM, SERVICE_TYPE_OPTIONS_LIMIT } from '../maintenance.constants';
import {
  toRuleCreate,
  toRuleFormData,
  type MaintenanceRule,
  type RuleFormData,
  type ServiceType,
} from '../maintenance.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';

/** The shop's plans, with the create/edit dialog and the delete confirmation. */
export function useMaintenanceRules() {
  const { maintenanceRules, serviceTypes } = useDomainServices();
  const [rules, setRules] = useState<MaintenanceRule[]>([]);
  const [serviceTypeOptions, setServiceTypeOptions] = useState<ServiceType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<MaintenanceRule | null>(null);
  const [deleting, setDeleting] = useState<MaintenanceRule | null>(null);
  const [formData, setFormData] = useState<RuleFormData>(EMPTY_RULE_FORM);
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const [loadedRules, catalog] = await Promise.all([
        maintenanceRules.getAll(),
        serviceTypes.filter({ page: 1, pageSize: SERVICE_TYPE_OPTIONS_LIMIT }),
      ]);
      setRules(loadedRules);
      setServiceTypeOptions(catalog.data);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [maintenanceRules, serviceTypes]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setFormData(EMPTY_RULE_FORM);
    setIsFormOpen(true);
  };

  const openEdit = (rule: MaintenanceRule) => {
    setEditing(rule);
    setFormData(toRuleFormData(rule));
    setIsFormOpen(true);
  };

  const closeDialogs = () => {
    setIsFormOpen(false);
    setEditing(null);
    setDeleting(null);
  };

  const run = async (action: () => Promise<unknown>, done: string) => {
    setIsSaving(true);
    try {
      await action();
      toast.success(done);
      closeDialogs();
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const save = () => {
    const body = toRuleCreate(formData);
    return editing
      ? run(() => maintenanceRules.update(editing.id, body), 'Plan actualizado.')
      : run(() => maintenanceRules.create(body), 'Plan creado.');
  };

  const remove = () =>
    deleting ? run(() => maintenanceRules.remove(deleting.id), 'Plan borrado.') : Promise.resolve();

  const toggleActive = (rule: MaintenanceRule) =>
    run(
      () => maintenanceRules.update(rule.id, { active: !rule.active }),
      rule.active ? 'Plan pausado.' : 'Plan activado.'
    );

  return {
    rules,
    serviceTypeOptions,
    isLoading,
    loadError,
    isFormOpen,
    isEditing: editing !== null,
    deleting,
    formData,
    isSaving,
    setFormData,
    openCreate,
    openEdit,
    openDelete: setDeleting,
    closeDialogs,
    save,
    remove,
    toggleActive,
    reload: load,
  };
}
