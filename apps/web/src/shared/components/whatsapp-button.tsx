import { Button } from '@core/ui';
import { MessageCircleIcon } from 'lucide-react';

import { whatsAppLink } from '../whatsapp';

import { analytics } from '@/lib/analytics';


interface WhatsAppButtonProps {
  phone: string | null;
  message: string;
  label?: string;
  size?: 'sm' | 'default';
}

/** Opens WhatsApp with the message written; the person reviews it and presses send. */
export function WhatsAppButton({
  phone,
  message,
  label = 'Avisar por WhatsApp',
  size = 'sm',
}: WhatsAppButtonProps) {
  return (
    <Button variant="outline" size={size} asChild>
      <a
        href={whatsAppLink(phone, message)}
        target="_blank"
        rel="noopener noreferrer"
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
