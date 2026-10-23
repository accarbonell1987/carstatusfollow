import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@core/ui';
import { CircleXIcon, XIcon } from 'lucide-react';

import { describeDueVehicle, type MaintenanceDue } from '../maintenance.types';

interface DismissDueDialogProps {
  due: MaintenanceDue | null;
  isBusy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/** Dropping a reminder cannot be undone, so it asks first. */
export function DismissDueDialog({ due, isBusy, onConfirm, onClose }: DismissDueDialogProps) {
  return (
    <Dialog
      open={due !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Descartar recordatorio</DialogTitle>
          <DialogDescription>
            {due ? (
              <>
                Vas a descartar <strong>{due.serviceType.name}</strong> de{' '}
                <strong>{describeDueVehicle(due.vehicle)}</strong>. Sirve si el vehículo ya no viene
                o se hizo el service en otro lado. Vuelve a aparecer cuando se termine otra orden
                con este service.
              </>
            ) : null}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={isBusy}>
              <XIcon />
              Cancelar
            </Button>
          </DialogClose>
          <Button variant="destructive" onClick={onConfirm} disabled={isBusy}>
            <CircleXIcon />
            {isBusy ? 'Descartando…' : 'Descartar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
