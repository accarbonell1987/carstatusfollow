import { NavigationIcon } from 'lucide-react';

import { getDirectionsUrl, getMapEmbedUrl } from '@/lib/map-links';

interface LocationMapProps {
  latitude: number;
  longitude: number;
  /** What the point is, for screen readers and the iframe title. */
  label: string;
}

/** A small map of one point with a link to get directions there. */
export function LocationMap({ latitude, longitude, label }: LocationMapProps) {
  const point = { latitude, longitude };

  return (
    <div className="flex flex-col gap-2">
      <iframe
        title={`Mapa: ${label}`}
        src={getMapEmbedUrl(point)}
        className="h-48 w-full rounded-md border"
        loading="lazy"
        referrerPolicy="no-referrer"
      />
      <a
        href={getDirectionsUrl(point)}
        target="_blank"
        rel="noopener noreferrer"
        className="text-primary inline-flex items-center gap-1 self-start text-sm font-medium hover:underline"
      >
        <NavigationIcon className="h-4 w-4" />
        Cómo llegar
      </a>
    </div>
  );
}
