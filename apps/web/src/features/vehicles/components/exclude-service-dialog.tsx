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
import { CircleMinusIcon, XIcon } from 'lucide-react';

import type { VehiclePlanItem } from '@/types/entities';

interface ExcludeServiceDialogProps {
  item: VehiclePlanItem | null;
  vehicleName: string;
  isBusy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/** Taking a service off drops its reminder, so it asks first. */
export function ExcludeServiceDialog({
  item,
  vehicleName,
  isBusy,
  onConfirm,
  onClose,
}: ExcludeServiceDialogProps) {
  return (
    <Dialog
      open={item !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Quitar de este vehículo</DialogTitle>
          <DialogDescription>
            {item ? (
              <>
                Vas a quitar <strong>{item.serviceType.name}</strong> de{' '}
                <strong>{vehicleName}</strong>. Se borra su recordatorio y no se agenda más para
                este vehículo, aunque el taller tenga un plan para ese service. Lo podés volver a
                agregar cuando quieras.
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
            <CircleMinusIcon />
            {isBusy ? 'Quitando…' : 'Quitar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
