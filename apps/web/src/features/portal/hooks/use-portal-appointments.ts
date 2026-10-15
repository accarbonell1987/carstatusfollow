'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import type { AppointmentRequest, PortalAppointments } from '../portal.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { getErrorMessage } from '@/shared';

/** The customer's appointments, asking for a new one and cancelling. */
export function usePortalAppointments() {
  const { portal } = useDomainServices();
  const [data, setData] = useState<PortalAppointments | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isRequesting, setIsRequesting] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await portal.listAppointments());
      setLoadError(null);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    }
  }, [portal]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Resolves true once the shop has the request. */
  const request = async (input: AppointmentRequest): Promise<boolean> => {
    setIsRequesting(true);
    setRequestError(null);
    try {
      await portal.requestAppointment(input);
      toast.success('Listo, le pediste el turno al taller. Te avisamos por email cuando responda.');
      await load();
      return true;
    } catch (error) {
      setRequestError(getErrorMessage(error));
      return false;
    } finally {
      setIsRequesting(false);
    }
  };

  const cancel = async (id: string) => {
    setCancellingId(id);
    try {
      await portal.cancelAppointment(id);
      toast.success('Turno cancelado.');
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setCancellingId(null);
    }
  };

  return {
    appointments: data?.appointments ?? [],
    earliestDate: data?.earliestDate ?? null,
    latestDate: data?.latestDate ?? null,
    loadError,
    isRequesting,
    requestError,
    clearRequestError: () => {
      setRequestError(null);
    },
    cancellingId,
    request,
    cancel,
  };
}
