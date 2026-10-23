import { Button } from '@core/ui';
import { MessageCircleIcon } from 'lucide-react';

import { hasWhatsAppNumber, whatsAppLink } from '../whatsapp';

import { analytics } from '@/lib/analytics';

interface WhatsAppButtonProps {
  phone: string | null;
  message: string;
  label?: string;
  size?: 'sm' | 'default';
  variant?: 'outline' | 'ghost' | undefined;
  className?: string | undefined;
}

/**
 * Opens WhatsApp with the message written; the person reviews it and presses send. The
 * label is always the same; without a usable phone the tooltip says WhatsApp will ask who to
 * send it to.
 */
export function WhatsAppButton({
  phone,
  message,
  label = 'WhatsApp',
  size = 'sm',
  variant = 'outline',
  className,
}: WhatsAppButtonProps) {
  const direct = hasWhatsAppNumber(phone);
  return (
    <Button variant={variant} size={size} className={className} asChild>
      <a
        href={whatsAppLink(phone, message)}
        target="_blank"
        rel="noopener noreferrer"
        title={
          direct
            ? undefined
            : 'El cliente no tiene un celular cargado: elegí el contacto en WhatsApp.'
        }
        onClick={() => {
          analytics.track('whatsapp_opened');
        }}
      >
        <MessageCircleIcon />
        {label}
      </a>
    </Button>
  );
}
