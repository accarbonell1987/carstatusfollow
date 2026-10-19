'use client';

import {
  Alert,
  AlertDescription,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Spinner,
} from '@core/ui';
import { CopyIcon } from 'lucide-react';

import { WhatsAppButton } from './whatsapp-button';

import type { PortalLinkShare } from '@/types/entities';

interface PortalLinkDialogProps {
  /** Who the link is for; null keeps the dialog closed. */
  customer: { name: string; phone: string | null } | null;
  link: PortalLinkShare | null;
  /** The WhatsApp message with the link in it. */
  message: string;
  isCreating: boolean;
  errorMessage: string | null;
  onCopy: () => void;
  onClose: () => void;
}

const dateFormat = new Intl.DateTimeFormat('es-AR', { dateStyle: 'long' });

/** A customer's portal link, ready to copy or send by WhatsApp. */
export function PortalLinkDialog({
  customer,
  link,
  message,
  isCreating,
  errorMessage,
  onCopy,
  onClose,
}: PortalLinkDialogProps) {
  return (
    <Dialog
      open={customer !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Link del portal para {customer?.name}</DialogTitle>
          <DialogDescription>
            Con este link ve el estado de sus vehículos, el historial y los próximos services, sin
            contraseña.
            {link ? ` Sirve hasta el ${dateFormat.format(new Date(link.expiresAt))}.` : ''}
          </DialogDescription>
        </DialogHeader>
        {errorMessage ? (
          <Alert variant="destructive">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}
        {isCreating ? <Spinner className="mx-auto" /> : null}
        {link ? (
          <Input
            readOnly
            value={link.url}
            aria-label="Link del portal"
            onFocus={(event) => {
              event.target.select();
            }}
          />
        ) : null}
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={onCopy} disabled={!link}>
            <CopyIcon />
            Copiar
          </Button>
          {link && customer ? (
            <WhatsAppButton phone={customer.phone} message={message} label="Enviar por WhatsApp" />
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
