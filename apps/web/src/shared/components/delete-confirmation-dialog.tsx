'use client';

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
import { Trash2Icon, XIcon } from 'lucide-react';

export interface DeleteConfirmationDialogProps {
  /** Whether the dialog is open */
  open: boolean;
  /** Callback when open state changes */
  onOpenChange: (open: boolean) => void;
  /** Name of the entity type, as it reads after "Borrar" (e.g., "cliente") */
  entityType: string;
  /** Display name of the item being deleted */
  itemName: string;
  /** Callback when delete is confirmed */
  onConfirm: () => void;
  /** Whether a delete operation is in progress */
  loading?: boolean;
}

export function DeleteConfirmationDialog({
  open,
  onOpenChange,
  entityType,
  itemName,
  onConfirm,
  loading = false,
}: DeleteConfirmationDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Borrar {entityType}</DialogTitle>
          <DialogDescription>
            Vas a borrar <strong>{itemName}</strong>. No se puede deshacer.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={loading}>
              <XIcon />
              Cancelar
            </Button>
          </DialogClose>
          <Button variant="destructive" onClick={onConfirm} disabled={loading}>
            <Trash2Icon />
            {loading ? 'Borrando…' : 'Borrar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
