import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@core/ui';
import type { ReactNode } from 'react';

interface VisitDialogProps {
  /** What the dialog is about: "Orden #12", a repair's title. Null keeps it closed. */
  title: string | null;
  children: ReactNode;
  onClose: () => void;
}

/** A past visit, opened from the history: the same card the visit had while in the shop. */
export function VisitDialog({ title, children, onClose }: VisitDialogProps) {
  return (
    <Dialog
      open={title !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
