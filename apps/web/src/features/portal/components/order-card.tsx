import { Button, Card, CardContent, CardHeader, CardTitle } from '@core/ui';
import { HammerIcon, ImageIcon } from 'lucide-react';

import type { OrderPhotosState } from '../hooks/use-portal-order-photos';
import { orderStatusScenes } from '../portal.constants';
import { formatDate, formatOdometer, type PortalOrder, type Photo } from '../portal.types';

import { OrderProgress } from './order-progress';
import { OrderStatusBadge } from './order-status-badge';

import { formatMoney } from '@/shared';
import { Scene, StatusBadge } from '@/shared/components';
import type { UsageUnit } from '@/types/entities';

interface OrderCardProps {
  order: PortalOrder;
  currency: string;
  usageUnit: UsageUnit;
  /** The visit in progress shows where it stands; past ones show only their status. */
  isCurrent: boolean;
  /** Set when the order is a stage of a repair: it says which, and its end is not "ready". */
  stageLabel?: string | undefined;
  photos: OrderPhotosState;
  onShowPhotos: () => void;
  onOpenPhoto: (photo: Photo) => void;
}

/** One visit: why the vehicle came in, what was done and what it cost. */
export function OrderCard({
  order,
  currency,
  usageUnit,
  isCurrent,
  stageLabel,
  photos,
  onShowPhotos,
  onOpenPhoto,
}: OrderCardProps) {
  const date = formatDate(order.finishedAt ?? order.openedAt);
  const scene = isCurrent ? orderStatusScenes[order.status] : undefined;
  const heading = [
    `Orden #${String(order.number)}`,
    date,
    order.odometerIn === null ? null : formatOdometer(order.odometerIn, usageUnit),
  ].filter(Boolean);

  return (
    <Card className={scene ? 'overflow-hidden pt-0' : undefined}>
      {scene ? (
        <div className="bg-muted/60 flex flex-col items-center gap-1 border-b px-4 pt-4 pb-3">
          <Scene
            illustration={scene.illustration}
            isLooping={scene.isLooping}
            className="h-32 w-40"
          />
          <p className="font-semibold">{scene.title}</p>
        </div>
      ) : null}
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
        <CardTitle className="text-base">{heading.join(' · ')}</CardTitle>
        {isCurrent ? null : stageLabel &&
          (order.status === 'finished' || order.status === 'delivered') ? (
          <StatusBadge tone="neutral">Etapa hecha</StatusBadge>
        ) : (
          <OrderStatusBadge status={order.status} />
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {stageLabel ? (
          <p className="text-primary -mt-2 flex items-center gap-1.5 text-xs font-semibold">
            <HammerIcon className="size-3.5" />
            {stageLabel}
          </p>
        ) : null}
        {isCurrent ? <OrderProgress status={order.status} /> : null}
        {order.complaint || order.diagnosis ? (
          <dl className="flex flex-col gap-2 text-sm">
            {order.complaint ? (
              <div>
                <dt className="text-muted-foreground">Motivo</dt>
                <dd>{order.complaint}</dd>
              </div>
            ) : null}
            {order.diagnosis ? (
              <div>
                <dt className="text-muted-foreground">Diagnóstico</dt>
                <dd>{order.diagnosis}</dd>
              </div>
            ) : null}
          </dl>
        ) : null}
        {order.items.length > 0 ? (
          <div className="flex flex-col gap-1 text-sm">
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between gap-4">
                <span>
                  {item.quantity === 1 ? '' : `${String(item.quantity)} × `}
                  {item.description}
                </span>
                <span className="tabular-nums">{formatMoney(item.lineTotal, currency)}</span>
              </div>
            ))}
            {order.tax > 0 ? (
              <div className="text-muted-foreground flex justify-between gap-4">
                <span>Impuestos</span>
                <span className="tabular-nums">{formatMoney(order.tax, currency)}</span>
              </div>
            ) : null}
            <div className="flex justify-between gap-4 border-t pt-2 font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatMoney(order.total, currency)}</span>
            </div>
          </div>
        ) : null}
        <OrderPhotos photos={photos} onShowPhotos={onShowPhotos} onOpenPhoto={onOpenPhoto} />
      </CardContent>
    </Card>
  );
}

function OrderPhotos({
  photos,
  onShowPhotos,
  onOpenPhoto,
}: Pick<OrderCardProps, 'photos' | 'onShowPhotos' | 'onOpenPhoto'>) {
  if (photos.photos === null) {
    return (
      <div className="flex flex-col gap-2">
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={onShowPhotos}
          disabled={photos.isLoading}
        >
          <ImageIcon />
          Ver fotos
        </Button>
        {photos.loadError ? <p className="text-destructive text-sm">{photos.loadError}</p> : null}
      </div>
    );
  }

  if (photos.photos.length === 0) {
    return <p className="text-muted-foreground text-sm">Esta visita no tiene fotos.</p>;
  }

  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {photos.photos.map((photo) => (
        <button
          key={photo.id}
          type="button"
          className="bg-muted aspect-square overflow-hidden rounded-md"
          onClick={() => {
            onOpenPhoto(photo);
          }}
          aria-label={photo.caption ?? 'Ver foto'}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- signed links from object storage, not optimizable by next/image */}
          <img
            src={photo.thumbnailUrl ?? photo.url}
            alt={photo.caption ?? ''}
            className="h-full w-full object-cover"
          />
        </button>
      ))}
    </div>
  );
}
