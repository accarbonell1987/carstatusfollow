import { Button } from '@core/ui';
import { NavigationIcon } from 'lucide-react';

import { getDirectionsUrl, getMapEmbedUrl, getWazeUrl } from '@/lib/map-links';

interface LocationMapProps {
  latitude: number;
  longitude: number;
  /** What the point is, for screen readers and the iframe title. */
  label: string;
}

/**
 * A map of one point with buttons to go there now. "Ir ahora" is the main action, full
 * width on a phone; Waze sits next to it for those who drive with it.
 */
export function LocationMap({ latitude, longitude, label }: LocationMapProps) {
  const point = { latitude, longitude };

  return (
    <div className="flex flex-col gap-3">
      <iframe
        title={`Mapa: ${label}`}
        src={getMapEmbedUrl(point)}
        className="h-56 w-full rounded-md border sm:h-64"
        loading="lazy"
        referrerPolicy="no-referrer"
      />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button asChild variant="outline">
          <a href={getWazeUrl(point)} target="_blank" rel="noopener noreferrer">
            Abrir en Waze
          </a>
        </Button>
        <Button asChild size="lg">
          <a href={getDirectionsUrl(point)} target="_blank" rel="noopener noreferrer">
            <NavigationIcon />
            Ir ahora
          </a>
        </Button>
      </div>
    </div>
  );
}
