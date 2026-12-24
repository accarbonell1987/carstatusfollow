import { Button, Card, CardContent, CardHeader, CardTitle, Spinner } from '@core/ui';
import { CalendarPlusIcon } from 'lucide-react';

import { appointmentScenes } from '../portal.constants';
import { describeAppointmentTime, isStillAhead, type PortalAppointment } from '../portal.types';

import { AppointmentStatusBadge } from './appointment-status-badge';

import { Scene } from '@/shared/components';

interface AppointmentsCardProps {
  title: string;
  appointments: PortalAppointment[];
  /** Fixed by the page, so every row agrees on what is still ahead. */
  now: Date;
  /** Name the vehicle on each row, when the list mixes vehicles. */
  showVehicle: boolean;
  cancellingId: string | null;
  onCancel: (appointment: PortalAppointment) => void;
  downloadingId: string | null;
  onAddToCalendar: (appointment: PortalAppointment) => void;
}

/** The customer's appointments: when, what for, and the shop's answer. */
export function AppointmentsCard({
  title,
  appointments,
  now,
  showVehicle,
  cancellingId,
  onCancel,
  downloadingId,
  onAddToCalendar,
}: AppointmentsCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y">
          {appointments.map((appointment) => {
            const scene = appointmentScenes[appointment.status];
            return (
              <li key={appointment.id} className="flex flex-col gap-2 py-3">
                <div className="flex items-start justify-between gap-3">
                  {scene ? <Scene illustration={scene} className="size-12" /> : null}
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="font-medium">{describeAppointmentTime(appointment)}</span>
                    <span className="text-muted-foreground text-sm">
                      {[
                        showVehicle
                          ? `${appointment.vehicle.make} ${appointment.vehicle.model}`
                          : null,
                        appointment.serviceType?.name ?? null,
                        appointment.reason,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </div>
                  <AppointmentStatusBadge status={appointment.status} />
                </div>
                {appointment.shopMessage ? (
                  <p className="bg-muted rounded-md px-3 py-2 text-sm">
                    <span className="font-medium">El taller: </span>
                    {appointment.shopMessage}
                  </p>
                ) : null}
                {isStillAhead(appointment, now) ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="ghost"
                      className="text-muted-foreground"
                      disabled={cancellingId === appointment.id}
                      onClick={() => {
                        onCancel(appointment);
                      }}
                    >
                      {cancellingId === appointment.id ? <Spinner /> : null}
                      Cancelar turno
                    </Button>
                    {appointment.status === 'confirmed' ? (
                      <Button
                        variant="outline"
                        disabled={downloadingId === appointment.id}
                        onClick={() => {
                          onAddToCalendar(appointment);
                        }}
                      >
                        {downloadingId === appointment.id ? <Spinner /> : <CalendarPlusIcon />}
                        Agregar al calendario
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
