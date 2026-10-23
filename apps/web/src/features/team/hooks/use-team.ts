'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';
import type { StaffRole, TeamMember } from '@/types/entities';

/** The organization's people and the role change in flight, one at a time per person. */
export function useTeam() {
  const { team } = useDomainServices();
  const [members, setMembers] = useState<TeamMember[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setMembers(await team.list());
    } catch (error) {
      setLoadError(getErrorMessage(error));
    }
  }, [team]);

  useEffect(() => {
    void load();
  }, [load]);

  const setRole = async (member: TeamMember, role: StaffRole | null) => {
    setSavingId(member.id);
    try {
      const saved = await team.setRole(member.id, role);
      setMembers((current) =>
        current ? current.map((stored) => (stored.id === saved.id ? saved : stored)) : current
      );
      toast.success('Rol actualizado. Vale desde la próxima vez que abra CarStatus.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSavingId(null);
    }
  };

  return { members, loadError, savingId, reload: load, setRole };
}
