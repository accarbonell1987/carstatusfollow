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

import type { StaffMember } from '../staff.types';

import { PasswordField } from './password-field';

import { isPasswordLongEnough } from '@/shared';

interface ResetPasswordDialogProps {
  /** Mount it with a key per member so the field starts empty. */
  member: StaffMember;
  isSaving: boolean;
  onSubmit: (password: string) => void;
  onClose: () => void;
}

/** For a member who forgot theirs. Their open sessions end, so it says so before saving. */
export function ResetPasswordDialog({
  member,
  isSaving,
  onSubmit,
  onClose,
}: ResetPasswordDialogProps) {
  const [password, setPassword] = useState('');

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(password);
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
            <DialogTitle>Nueva contraseña para {member.name}</DialogTitle>
            <DialogDescription>
              Su contraseña actual deja de servir y se cierran sus sesiones abiertas en todos los
              dispositivos.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <PasswordField
              id="member-reset-password"
              label="Contraseña nueva"
              value={password}
              onChange={setPassword}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving || !isPasswordLongEnough(password)}>
              {isSaving ? 'Guardando…' : 'Cambiar contraseña'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
