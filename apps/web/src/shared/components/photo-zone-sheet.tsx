'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  cn,
} from '@core/ui';
import { CheckIcon } from 'lucide-react';
import { useState } from 'react';

import { damageZoneLabels } from '../intake';
import {
  assignPhotoZone,
  describeZoneCounts,
  getZoneChoices,
  toggleSelectedPhoto,
} from '../photo-zones';

import type { DamageZone, VehicleType } from '@/types/entities';

export interface PhotoZoneSheetPhoto {
  id: string;
  previewUrl: string;
}

export interface PhotoZoneSheetProps {
  /** The photos just picked; the sheet is open while there are any. */
  photos: readonly PhotoZoneSheetPhoto[];
  /** Decides which zones are offered (the ones of its damage map); a car while unknown. */
  vehicleType: VehicleType | null | undefined;
  /** What the confirm button says: "Subir" where the photos go up right away. */
  confirmLabel?: string | undefined;
  onConfirm: (tagged: { id: string; zone: DamageZone | null }[]) => void;
  onCancel: () => void;
}

/**
 * Tags the photos just picked by the part of the vehicle they show: tap several, tap a zone
 * and all of them get it; repeat for the next ones. Skipping is one tap: "Subir" as they are.
 */
export function PhotoZoneSheet({
  photos,
  vehicleType,
  confirmLabel = 'Subir',
  onConfirm,
  onCancel,
}: PhotoZoneSheetProps) {
  const [zones, setZones] = useState<Record<string, DamageZone | null>>({});
  const [selected, setSelected] = useState<string[]>([]);

  const items = photos.map((photo) => ({ ...photo, zone: zones[photo.id] ?? null }));
  const summary = describeZoneCounts(items);
  const hasSelection = selected.length > 0;
  const areAllSelected = items.length > 0 && selected.length === items.length;

  const assign = (zone: DamageZone | null) => {
    const tagged = assignPhotoZone(items, selected, zone);
    setZones(Object.fromEntries(tagged.map((item) => [item.id, item.zone])));
    // The next tap starts a new group.
    setSelected([]);
  };

  return (
    <Dialog
      open={photos.length > 0}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onCancel();
        }
      }}
    >
      <DialogContent
        className="max-h-[90dvh] overflow-y-auto sm:max-w-xl"
        data-slot="photo-zone-sheet"
      >
        <DialogHeader>
          <DialogTitle>Etiquetar fotos</DialogTitle>
          <DialogDescription>
            Tocá las fotos que van juntas y elegí qué parte del vehículo muestran. Si no hace falta,
            subilas directo.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between gap-2">
          <p className="text-muted-foreground text-xs">
            {hasSelection
              ? `${String(selected.length)} de ${String(items.length)} elegidas`
              : `${String(items.length)} ${items.length === 1 ? 'foto' : 'fotos'}`}
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setSelected(areAllSelected ? [] : items.map((item) => item.id));
            }}
          >
            {areAllSelected ? 'Quitar selección' : 'Elegir todas'}
          </Button>
        </div>

        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {items.map((item, index) => {
            const isSelected = selected.includes(item.id);
            const zoneLabel = item.zone ? damageZoneLabels[item.zone] : null;
            const name = `Foto ${String(index + 1)}`;
            return (
              <li key={item.id} data-photo={item.id} className="flex flex-col gap-1">
                <button
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={zoneLabel ? `${name}: ${zoneLabel}` : name}
                  className={cn(
                    'bg-muted focus-visible:ring-ring relative aspect-square w-full overflow-hidden rounded-md border-2 focus-visible:ring-2 focus-visible:outline-none',
                    isSelected ? 'border-primary' : 'border-transparent'
                  )}
                  onClick={() => {
                    setSelected((current) => toggleSelectedPhoto(current, item.id));
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- a local preview */}
                  <img src={item.previewUrl} alt="" className="size-full object-cover" />
                  {isSelected ? (
                    <span className="bg-primary text-primary-foreground absolute top-1 right-1 rounded-full p-0.5">
                      <CheckIcon className="size-3" aria-hidden="true" />
                    </span>
                  ) : null}
                </button>
                <span
                  className={cn(
                    'min-h-8 text-center text-xs leading-tight',
                    zoneLabel ? 'text-foreground' : 'text-muted-foreground'
                  )}
                >
                  {zoneLabel ?? 'Sin zona'}
                </span>
              </li>
            );
          })}
        </ul>

        <div role="group" aria-label="Zona" className="flex flex-wrap gap-2">
          {getZoneChoices(vehicleType).map((zone) => (
            <Button
              key={zone}
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              data-zone={zone}
              disabled={!hasSelection}
              onClick={() => {
                assign(zone);
              }}
            >
              {damageZoneLabels[zone]}
            </Button>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-full"
            data-zone="none"
            disabled={!hasSelection}
            onClick={() => {
              assign(null);
            }}
          >
            Sin zona
          </Button>
        </div>

        {summary.length > 0 ? (
          <p className="text-muted-foreground text-sm" data-slot="zone-summary">
            {summary.join(' · ')}
          </p>
        ) : null}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={() => {
              onConfirm(items.map(({ id, zone }) => ({ id, zone })));
            }}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
