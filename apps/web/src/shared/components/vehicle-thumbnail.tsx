import { cn } from '@core/ui';
import { CarIcon } from 'lucide-react';

const sizes = {
  sm: 'size-10 rounded-md',
  md: 'size-14 rounded-md',
  lg: 'size-20 rounded-lg',
  /** The width of its box; the caller gives the shape, such as `aspect-[4/3]`. */
  fill: 'w-full',
} as const;

interface VehicleThumbnailProps {
  /** The cover's link; without one, a car icon stands in. */
  url: string | null | undefined;
  size?: keyof typeof sizes | undefined;
  className?: string | undefined;
}

/** A vehicle's cover photo, small, next to its name in a list or a card. */
export function VehicleThumbnail({ url, size = 'sm', className }: VehicleThumbnailProps) {
  return (
    <span
      className={cn(
        'bg-muted text-muted-foreground flex shrink-0 items-center justify-center overflow-hidden',
        sizes[size],
        className
      )}
      aria-hidden
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- signed links from object storage
        <img
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      ) : (
        <CarIcon className="size-1/2" />
      )}
    </span>
  );
}
