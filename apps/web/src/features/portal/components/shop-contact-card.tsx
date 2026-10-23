import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@core/ui';
import { GlobeIcon, MailIcon, MapPinIcon, PhoneIcon } from 'lucide-react';

import { ShopWhatsAppButton } from './shop-whatsapp-button';

import { LocationMap } from '@/components';
import type { ShopContact } from '@/types/entities';

interface ShopContactCardProps {
  shop: ShopContact;
  /** From `shopWhatsAppLink`; with it the card leads with a WhatsApp button. */
  whatsAppHref?: string | null | undefined;
}

/** Where the shop is and how to call it. Renders nothing until the owner fills it in. */
export function ShopContactCard({ shop, whatsAppHref = null }: ShopContactCardProps) {
  const { name, slogan, address, phone, email, website, location } = shop;
  if (!slogan && !address && !phone && !email && !website && !location) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{name}</CardTitle>
        {slogan ? <CardDescription>{slogan}</CardDescription> : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {address ? (
          <p className="flex items-start gap-2">
            <MapPinIcon className="text-muted-foreground mt-0.5 h-4 w-4 shrink-0" />
            {address}
          </p>
        ) : null}
        {phone ? (
          <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="flex items-center gap-2">
            <PhoneIcon className="text-muted-foreground h-4 w-4 shrink-0" />
            <span className="text-primary font-medium hover:underline">{phone}</span>
          </a>
        ) : null}
        {email ? (
          <a href={`mailto:${email}`} className="flex items-center gap-2">
            <MailIcon className="text-muted-foreground h-4 w-4 shrink-0" />
            <span className="text-primary font-medium break-all hover:underline">{email}</span>
          </a>
        ) : null}
        {website ? (
          <a href={website} target="_blank" rel="noreferrer" className="flex items-center gap-2">
            <GlobeIcon className="text-muted-foreground h-4 w-4 shrink-0" />
            <span className="text-primary font-medium break-all hover:underline">
              {website.replace(/^https?:\/\//, '')}
            </span>
          </a>
        ) : null}
        {phone ? (
          <div className="grid grid-cols-2 gap-2">
            <ShopWhatsAppButton href={whatsAppHref} label="WhatsApp" variant="default" />
            <Button variant="outline" asChild className={whatsAppHref ? undefined : 'col-span-2'}>
              <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
                <PhoneIcon />
                Llamar
              </a>
            </Button>
          </div>
        ) : null}
        {location ? (
          <LocationMap latitude={location.latitude} longitude={location.longitude} label={name} />
        ) : null}
      </CardContent>
    </Card>
  );
}
