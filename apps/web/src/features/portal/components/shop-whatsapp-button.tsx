import { Button } from '@core/ui';
import { MessageCircleIcon } from 'lucide-react';

import { analytics } from '@/lib/analytics';

interface ShopWhatsAppButtonProps {
  /** From `shopWhatsAppLink`; the button is left out without one. */
  href: string | null;
  /** Without a label it is an icon, for the header. */
  label?: string | undefined;
  variant?: 'default' | 'outline' | undefined;
  className?: string | undefined;
}

/** Opens a chat with the shop, one tap from anywhere in the portal. */
export function ShopWhatsAppButton({
  href,
  label,
  variant = 'outline',
  className,
}: ShopWhatsAppButtonProps) {
  if (!href) {
    return null;
  }
  return (
    <Button variant={variant} size={label ? 'default' : 'icon'} className={className} asChild>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label ? undefined : 'Escribirle al taller por WhatsApp'}
        title={label ? undefined : 'Escribirle al taller por WhatsApp'}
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
