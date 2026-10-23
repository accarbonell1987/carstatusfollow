import { photoSlotLabels } from './order-photos';
import { stageLabels } from './order-stages';

import type {
  CustomerNotice,
  Photo,
  ServiceOrderIntake,
  ServiceOrderStatus,
  ServiceOrderStatusChange,
} from '@/types/entities';

export interface ActivityEntry {
  id: string;
  kind: 'status' | 'photo' | 'notice' | 'intake';
  text: string;
  /** Who did it; null when the system does not record that (photos). */
  who: string | null;
  at: string;
}

interface ActivitySources {
  history: ServiceOrderStatusChange[];
  photos: Photo[];
  notices: CustomerNotice[];
  intake: ServiceOrderIntake | null;
}

function describeStatus(status: ServiceOrderStatus): string {
  return status === 'cancelled' ? 'Cancelada' : stageLabels[status];
}

/**
 * What happened on the order, newest first: status changes, photos, notices sent and the
 * reception record. Items are not here because the API does not say when one was added.
 */
export function buildActivity({
  history,
  photos,
  notices,
  intake,
}: ActivitySources): ActivityEntry[] {
  const entries: ActivityEntry[] = [
    ...history.map((entry, index): ActivityEntry => ({
      id: `status-${String(index)}`,
      kind: 'status',
      text: entry.from === null ? 'Se abrió la orden' : `Pasó a ${describeStatus(entry.to)}`,
      who: entry.changedBy?.name ?? null,
      at: entry.at,
    })),
    ...photos.map((photo): ActivityEntry => ({
      id: `photo-${photo.id}`,
      kind: 'photo',
      text: photo.slot ? `Foto agregada: ${photoSlotLabels[photo.slot]}` : 'Foto agregada',
      who: null,
      at: photo.createdAt,
    })),
    ...notices.map((notice): ActivityEntry => ({
      id: `notice-${notice.id}`,
      kind: 'notice',
      text: `Aviso de ${describeStatus(notice.status)} a ${notice.recipient}`,
      who: notice.sentBy?.name ?? (notice.trigger === 'auto' ? 'Automático' : null),
      at: notice.createdAt,
    })),
  ];
  if (intake) {
    entries.push({
      id: 'intake',
      kind: 'intake',
      text: 'Se actualizó la recepción',
      who: intake.updatedBy?.name ?? null,
      at: intake.updatedAt,
    });
  }
  return entries.sort((a, b) => b.at.localeCompare(a.at));
}

interface NotifyAccess {
  canWrite: boolean;
  isEditable: boolean;
  /** Undefined while the customer's email is still loading. */
  hasEmail: boolean | undefined;
}

/** Why the "avisar al cliente" switch is locked, or null when it can be flipped. */
export function getNotifyBlockReason({
  canWrite,
  isEditable,
  hasEmail,
}: NotifyAccess): string | null {
  if (!canWrite) {
    return 'Sin permiso';
  }
  if (!isEditable) {
    return 'La orden ya está terminada';
  }
  if (hasEmail === false) {
    return 'Falta su mail';
  }
  return null;
}
