'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import {
  sortMembers,
  toStaffMemberCreate,
  type MemberFormData,
  type StaffDialog,
  type StaffMember,
  type StaffRole,
} from '../staff.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';

/** The team, the dialog open on it, and every change the owner can make. */
export function useStaff() {
  const { staff } = useDomainServices();
  const [members, setMembers] = useState<StaffMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<StaffDialog>(null);
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      setMembers(sortMembers(await staff.getAll()));
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [staff]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Runs one change; on success the dialog closes and the list reloads. */
  const runChange = async <R>(change: () => Promise<R>, successMessage: (result: R) => string) => {
    setIsSaving(true);
    try {
      const result = await change();
      toast.success(successMessage(result));
      setDialog(null);
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const add = (form: MemberFormData) =>
    runChange(
      () => staff.create(toStaffMemberCreate(form)),
      (member) =>
        member.hasOtherShops
          ? `Sumamos a ${member.name}. Ya tenía cuenta en otro taller: entra con su contraseña de siempre.`
          : `Sumamos a ${member.name}. Pasale su email y la contraseña para que entre.`
    );

  const changeRole = (member: StaffMember, role: StaffRole) =>
    runChange(
      () => staff.update(member.id, { role }),
      () => `Cambiamos el rol de ${member.name}.`
    );

  const resetPassword = (member: StaffMember, password: string) =>
    runChange(
      () => staff.resetPassword(member.id, password),
      () => `Nueva contraseña para ${member.name}. Cerramos sus sesiones abiertas.`
    );

  const remove = (member: StaffMember) =>
    runChange(
      () => staff.remove(member.id),
      () => `${member.name} ya no está en el equipo.`
    );

  return {
    members,
    isLoading,
    loadError,
    dialog,
    isSaving,
    openDialog: setDialog,
    closeDialog: () => {
      setDialog(null);
    },
    add,
    changeRole,
    resetPassword,
    remove,
  };
}
