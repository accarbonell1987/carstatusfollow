'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { APPOINTMENTS_PAGE_SIZE } from '../appointments.constants';
import type { Appointment, AppointmentConfirmation, AppointmentView } from '../appointments.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { usePendingAppointments } from '@/hooks/use-pending-appointments';
import { getErrorMessage } from '@/shared';

/** One tab of appointments at a time; every answer reloads it so the tabs stay in step. */
export function useAppointments() {
  const { appointments } = useDomainServices();
  const pending = usePendingAppointments();
  const [view, setView] = useState<AppointmentView>('pending');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Appointment[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isAnswering, setIsAnswering] = useState(false);
  const [answerError, setAnswerError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await appointments.listByView({
        view,
        page,
        pageSize: APPOINTMENTS_PAGE_SIZE,
      });
      setItems(result.data);
      setTotal(result.total);
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [appointments, view, page]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Resolves true once answered; the error stays for the dialog to show otherwise. */
  const answer = async (action: () => Promise<unknown>, done: string): Promise<boolean> => {
    setIsAnswering(true);
    setAnswerError(null);
    try {
      await action();
      toast.success(done);
      pending.refresh();
      await load();
      return true;
    } catch (error) {
      setAnswerError(getErrorMessage(error));
      return false;
    } finally {
      setIsAnswering(false);
    }
  };

  const confirm = (appointment: Appointment, confirmation: AppointmentConfirmation) =>
    answer(
      () => appointments.confirm(appointment.id, confirmation),
      appointment.customer.email
        ? 'Turno confirmado. Le mandamos un email al cliente.'
        : 'Turno confirmado. El cliente no tiene email: avisale por WhatsApp o teléfono.'
    );

  const decline = (appointment: Appointment, message: string | null) =>
    answer(
      () => appointments.decline(appointment.id, message),
      appointment.customer.email
        ? 'Turno rechazado. Le mandamos un email al cliente.'
        : 'Turno rechazado. El cliente no tiene email: avisale por WhatsApp o teléfono.'
    );

  const totalPages = Math.max(1, Math.ceil(total / APPOINTMENTS_PAGE_SIZE));

  return {
    view,
    items,
    total,
    page,
    totalPages,
    isLoading,
    loadError,
    isAnswering,
    answerError,
    clearAnswerError: () => {
      setAnswerError(null);
    },
    changeView: (next: AppointmentView) => {
      setView(next);
      setPage(1);
    },
    nextPage: () => {
      setPage((current) => Math.min(current + 1, totalPages));
    },
    previousPage: () => {
      setPage((current) => Math.max(current - 1, 1));
    },
    confirm,
    decline,
    reload: load,
  };
}
