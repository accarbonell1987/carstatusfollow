import { Card, CardContent } from '@core/ui';
import type { ReactNode } from 'react';

import { formatOdometer, type Photo, type PortalVehicle } from '../portal.types';

/** Small photos under the cover; the rest open from the "+N" tile. */
const STRIP_SIZE = 3;

interface VehicleHeroCardProps {
  vehicle: PortalVehicle;
  /** The vehicle's photos, cover included, oldest first. */
  photos: Photo[];
  isShowingAll: boolean;
  onShowAll: () => void;
  onOpen: (photo: Photo) => void;
  /** Buttons next to the name on a wide screen; a phone has them in the bar at the bottom. */
  actions?: ReactNode;
}

/**
 * The top of a vehicle in the portal: its cover photo large, what it is, and its other photos
 * small underneath. Without photos, only the name and facts.
 */
export function VehicleHeroCard({
  vehicle,
  photos,
  isShowingAll,
  onShowAll,
  onOpen,
  actions,
}: VehicleHeroCardProps) {
  const cover = photos.find((photo) => photo.isCover) ?? photos[0];
  const others = photos.filter((photo) => photo !== cover);
  const strip = isShowingAll ? others : others.slice(0, STRIP_SIZE);
  const hidden = others.length - strip.length;
  // The full photo once the list has loaded; the thumbnail from the overview until then.
  const coverUrl = cover?.url ?? vehicle.coverPhotoUrl;
  const facts = [
    vehicle.plate,
    vehicle.year === null ? null : String(vehicle.year),
    vehicle.currentOdometer > 0 ? formatOdometer(vehicle.currentOdometer, vehicle.usageUnit) : null,
  ].filter(Boolean);

  return (
    <Card className="overflow-hidden py-0">
      {coverUrl ? (
        <button
          type="button"
          className="bg-muted block aspect-video w-full focus-visible:outline-2"
          disabled={!cover}
          onClick={() => {
            if (cover) {
              onOpen(cover);
            }
          }}
          aria-label="Ver la foto del vehículo"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- signed links from object storage */}
          <img src={coverUrl} alt="" className="h-full w-full object-cover" />
        </button>
      ) : null}
      <CardContent className="flex flex-col gap-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="font-display text-2xl font-semibold">
              {vehicle.make} {vehicle.model}
            </h1>
            {facts.length > 0 ? (
              <p className="text-muted-foreground text-sm">{facts.join(' · ')}</p>
            ) : null}
          </div>
          {actions ? <div className="hidden gap-2 lg:flex">{actions}</div> : null}
        </div>
        {strip.length > 0 ? (
          <ul className="grid grid-cols-4 gap-2">
            {strip.map((photo, index) => (
              <li key={photo.id}>
                <button
                  type="button"
                  className="bg-muted block aspect-square w-full overflow-hidden rounded-md focus-visible:outline-2"
                  onClick={() => {
                    onOpen(photo);
                  }}
                  aria-label={photo.caption ?? `Ver foto ${String(index + 2)}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- signed links from object storage */}
                  <img
                    src={photo.thumbnailUrl ?? photo.url}
                    alt={photo.caption ?? ''}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </button>
              </li>
            ))}
            {hidden > 0 ? (
              <li>
                <button
                  type="button"
                  className="bg-muted text-muted-foreground flex aspect-square w-full items-center justify-center rounded-md text-sm font-medium focus-visible:outline-2"
                  onClick={onShowAll}
                  aria-label={`Ver ${String(hidden)} fotos más`}
                >
                  +{hidden}
                </button>
              </li>
            ) : null}
          </ul>
        ) : null}
      </CardContent>
    </Card>
  );
}
