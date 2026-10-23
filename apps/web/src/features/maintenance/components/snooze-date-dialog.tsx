'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldLabel,
  Input,
} from '@core/ui';
import { AlarmClockIcon, XIcon } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';

import { addDays, describeDueVehicle, type MaintenanceDue } from '../maintenance.types';

interface SnoozeDateDialogProps {
  due: MaintenanceDue | null;
  today: string;
  onConfirm: (until: string) => void;
  onClose: () => void;
}

/** Postpones to any later day, for when the quick picks do not fit. */
export function SnoozeDateDialog({ due, today, onConfirm, onClose }: SnoozeDateDialogProps) {
  const tomorrow = addDays(today, 1);
  const [until, setUntil] = useState('');

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onConfirm(until);
    setUntil('');
  };

  return (
    <Dialog
      open={due !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          setUntil('');
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-sm">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Posponer recordatorio</DialogTitle>
            <DialogDescription>
              {due ? `${due.serviceType.name} de ${describeDueVehicle(due.vehicle)}. ` : ''}
              Vuelve a la lista de llamados ese día.
            </DialogDescription>
          </DialogHeader>
          <Field className="py-4">
            <FieldLabel htmlFor="snooze-until">Hasta</FieldLabel>
            <Input
              id="snooze-until"
              type="date"
              min={tomorrow}
              value={until}
              onChange={(event) => {
                setUntil(event.target.value);
              }}
              required
              autoFocus
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              <XIcon />
              Cancelar
            </Button>
            <Button type="submit" disabled={until < tomorrow}>
              <AlarmClockIcon />
              Posponer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
