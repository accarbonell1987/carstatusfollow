import { Button } from '@core/ui';
import { CalendarPlusIcon } from 'lucide-react';

import { ShopWhatsAppButton } from './shop-whatsapp-button';

interface PortalActionBarProps {
  whatsAppHref: string | null;
  /** Missing while the shop takes no appointments. */
  onRequestAppointment?: (() => void) | undefined;
}

/**
 * On a phone, what the customer comes to do stays under the thumb: write to the shop and ask
 * for an appointment. Wide screens have both in the page itself.
 */
export function PortalActionBar({ whatsAppHref, onRequestAppointment }: PortalActionBarProps) {
  if (!whatsAppHref && !onRequestAppointment) {
    return null;
  }
  return (
    <div className="bg-background fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <ShopWhatsAppButton href={whatsAppHref} label="WhatsApp" />
      {onRequestAppointment ? (
        <Button className="flex-1" onClick={onRequestAppointment}>
          <CalendarPlusIcon />
          Pedir turno
        </Button>
      ) : null}
    </div>
  );
}
