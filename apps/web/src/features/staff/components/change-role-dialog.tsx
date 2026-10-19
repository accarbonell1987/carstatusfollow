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
import { useState, type SyntheticEvent } from 'react';

import type { StaffMember, StaffRole } from '../staff.types';

import { RoleField } from './role-field';

interface ChangeRoleDialogProps {
  /** Mount it with a key per member so the picker starts at their current role. */
  member: StaffMember;
  isSaving: boolean;
  onSubmit: (role: StaffRole) => void;
  onClose: () => void;
}

export function ChangeRoleDialog({ member, isSaving, onSubmit, onClose }: ChangeRoleDialogProps) {
  const [role, setRole] = useState<StaffRole>(member.role);

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(role);
  };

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
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Cambiar el rol de {member.name}</DialogTitle>
            <DialogDescription>
              Vale desde su próxima acción, sin volver a entrar.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <RoleField id="member-new-role" value={role} onChange={setRole} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving || role === member.role}>
              {isSaving ? 'Guardando…' : 'Guardar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
