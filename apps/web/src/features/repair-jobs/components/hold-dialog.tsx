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
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@core/ui';
import { PauseIcon, XIcon } from 'lucide-react';
import type { SyntheticEvent } from 'react';

import { validateHoldForm } from '../repair-jobs.types';

import { useSubmitAttempt } from '@/shared';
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
  const { errors, submit } = useSubmitAttempt(open, validateHoldForm({ reason }));
  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit(event.currentTarget, onSubmit, { reason: 'hold-reason' });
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
        <form noValidate onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Pausar la reparación</DialogTitle>
            <DialogDescription>
              Las órdenes no cambian. El cliente ve el motivo hasta que la reanudes.
            </DialogDescription>
          </DialogHeader>
          <Field className="py-4">
            <FieldLabel htmlFor="hold-reason" required>
              Motivo
            </FieldLabel>
            <DictatedTextarea
              id="hold-reason"
              aria-invalid={!!errors.reason}
              rows={2}
              maxLength={300}
              value={reason}
              placeholder="Esperando la aprobación del seguro"
              onChange={(value) => {
                onReasonChange(value);
              }}
            />
            <FieldDescription>Máximo 300 caracteres ({reason.length}/300).</FieldDescription>
            <FieldError>{errors.reason}</FieldError>
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              <XIcon />
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving}>
              <PauseIcon />
              {isSaving ? 'Pausando…' : 'Pausar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
