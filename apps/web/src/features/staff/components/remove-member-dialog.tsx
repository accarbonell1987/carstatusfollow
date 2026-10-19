'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@core/ui';

import type { StaffMember } from '../staff.types';

interface RemoveMemberDialogProps {
  member: StaffMember;
  isRemoving: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/** Irreversible from this screen (code-standard §4.4): says exactly what ends, then asks. */
export function RemoveMemberDialog({
  member,
  isRemoving,
  onConfirm,
  onClose,
}: RemoveMemberDialogProps) {
  return (
    <Dialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Quitar a {member.name} del equipo</DialogTitle>
          <DialogDescription>
            <strong>{member.name}</strong> ({member.email}) deja de entrar a este taller y se
            cierran sus sesiones abiertas acá. Las órdenes y fotos que cargó quedan. Para que
            vuelva, hay que sumarlo de nuevo.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isRemoving}>
            Cancelar
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={isRemoving}>
            {isRemoving ? 'Quitando…' : 'Quitar del equipo'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
