'use client';

import { Alert, AlertDescription, Badge, Button, Tabs, TabsList, TabsTrigger } from '@core/ui';
import { CalendarCheckIcon } from 'lucide-react';
import { useState } from 'react';

import { appointmentViews } from './appointments.constants';
import { toScheduledAt, type Appointment, type AppointmentView } from './appointments.types';
import {
  AppointmentsTable,
  ConfirmAppointmentDialog,
  DeclineAppointmentDialog,
  type ConfirmationFormData,
} from './components';
import { useAppointments } from './hooks';

import { usePermissions } from '@/hooks/use-permissions';
import { useStaffSession } from '@/hooks/use-staff-session';
import { Pagination, SearchInput } from '@/shared/components';

/** Visits customers asked for from the portal: answer them, and see what is coming. */
export function AppointmentsPage() {
  const appointments = useAppointments();
  const { canWriteRecords } = usePermissions();
  const { profile } = useStaffSession();
  // One "today" per visit, for the earliest day the confirm form offers.
  const [today] = useState(() => new Intl.DateTimeFormat('en-CA').format(new Date()));
  const [confirming, setConfirming] = useState<Appointment | null>(null);
  const [declining, setDeclining] = useState<Appointment | null>(null);
  const activeView =
    appointmentViews.find((option) => option.view === appointments.view) ?? appointmentViews[0];

  const openConfirm = (appointment: Appointment) => {
    appointments.clearAnswerError();
    setConfirming(appointment);
  };

  const openDecline = (appointment: Appointment) => {
    appointments.clearAnswerError();
    setDeclining(appointment);
  };

  const submitConfirm = (form: ConfirmationFormData) => {
    if (!confirming) {
      return;
    }
    void appointments
      .confirm(confirming, {
        scheduledAt: toScheduledAt(form.date, form.time),
        message: form.message.trim() === '' ? null : form.message.trim(),
      })
      .then((isDone) => {
        if (isDone) {
          setConfirming(null);
        }
      });
  };

  const submitDecline = (message: string) => {
    if (!declining) {
      return;
    }
    void appointments
      .decline(declining, message.trim() === '' ? null : message.trim())
      .then((isDone) => {
        if (isDone) {
          setDeclining(null);
        }
      });
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 flex items-center gap-3">
        <CalendarCheckIcon className="text-primary h-8 w-8" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Turnos</h1>
          <p className="text-muted-foreground text-sm">
            Los clientes los piden desde el portal; confirmá la hora o avisales que no se puede.
          </p>
        </div>
      </div>

      {appointments.loadError ? (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription className="flex items-center justify-between gap-4">
            {appointments.loadError}
            <Button
              variant="outline"
              onClick={() => {
                void appointments.reload();
              }}
            >
              Reintentar
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Tabs
          value={appointments.view}
          onValueChange={(value) => {
            appointments.changeView(value as AppointmentView);
          }}
        >
          <TabsList>
            {appointmentViews.map((option) => (
              <TabsTrigger key={option.view} value={option.view}>
                {option.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <SearchInput
          className="basis-full sm:basis-auto"
          value={appointments.search}
          onChange={appointments.changeSearch}
          placeholder="Cliente, teléfono o patente"
          label="Buscar turnos"
        />
        <Badge variant="secondary">
          {appointments.total} {appointments.total === 1 ? 'turno' : 'turnos'}
        </Badge>
      </div>

      <div className="rounded-lg border">
        <AppointmentsTable
          items={appointments.items}
          shopName={profile.shop.name}
          isLoading={appointments.isLoading}
          emptyMessage={activeView?.emptyMessage ?? ''}
          viewLabel={activeView?.label ?? ''}
          search={appointments.appliedSearch}
          onClearSearch={() => {
            appointments.changeSearch('');
          }}
          canAnswer={canWriteRecords}
          onConfirm={openConfirm}
          onDecline={openDecline}
        />
      </div>

      <Pagination
        page={appointments.page}
        totalPages={appointments.totalPages}
        onPrevious={appointments.previousPage}
        onNext={appointments.nextPage}
      />

      <ConfirmAppointmentDialog
        key={`confirm-${confirming?.id ?? 'closed'}`}
        appointment={confirming}
        today={today}
        isSubmitting={appointments.isAnswering}
        errorMessage={appointments.answerError}
        onSubmit={submitConfirm}
        onClose={() => {
          setConfirming(null);
        }}
      />

      <DeclineAppointmentDialog
        key={`decline-${declining?.id ?? 'closed'}`}
        appointment={declining}
        isSubmitting={appointments.isAnswering}
        errorMessage={appointments.answerError}
        onSubmit={submitDecline}
        onClose={() => {
          setDeclining(null);
        }}
      />
    </div>
  );
}
