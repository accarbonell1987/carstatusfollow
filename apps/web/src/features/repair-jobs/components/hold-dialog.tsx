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
} from '@core/ui';
import { PauseIcon, XIcon } from 'lucide-react';
import type { SyntheticEvent } from 'react';

import { DictatedTextarea } from '@/shared/components';

interface HoldDialogProps {
  open: boolean;
  reason: string;
  isSaving: boolean;
  onReasonChange: (reason: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

/** Pausing asks why: the customer reads the reason in the portal. */
export function HoldDialog({
  open,
  reason,
  isSaving,
  onReasonChange,
  onSubmit,
  onClose,
}: HoldDialogProps) {
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Pausar la reparación</DialogTitle>
            <DialogDescription>
              Las órdenes no cambian. El cliente ve el motivo hasta que la reanudes.
            </DialogDescription>
          </DialogHeader>
          <Field className="py-4">
            <FieldLabel htmlFor="hold-reason">Motivo</FieldLabel>
            <DictatedTextarea
              id="hold-reason"
              rows={2}
              maxLength={300}
              value={reason}
              placeholder="Esperando la aprobación del seguro"
              onChange={(value) => {
                onReasonChange(value);
              }}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              <XIcon />
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving || reason.trim() === ''}>
              <PauseIcon />
              {isSaving ? 'Pausando…' : 'Pausar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
