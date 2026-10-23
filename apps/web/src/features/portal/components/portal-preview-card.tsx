import { Card, CardContent } from '@core/ui';
import { CalendarIcon, GaugeIcon, WrenchIcon } from 'lucide-react';

const previews = [
  { icon: GaugeIcon, text: 'Cómo va tu vehículo en el taller' },
  { icon: WrenchIcon, text: 'Todo lo que se le hizo, visita por visita' },
  { icon: CalendarIcon, text: 'Pedir turno sin llamar' },
];

/** What the customer finds behind the link, so asking for it feels worth it. */
export function PortalPreviewCard() {
  return (
    <Card>
      <CardContent className="flex flex-col gap-2 p-4">
        <h2 className="text-sm font-semibold">¿Qué vas a ver?</h2>
        <ul className="flex flex-col gap-1.5">
          {previews.map(({ icon: Icon, text }) => (
            <li key={text} className="text-muted-foreground flex items-center gap-2 text-sm">
              <Icon className="text-primary size-4 shrink-0" aria-hidden />
              {text}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
