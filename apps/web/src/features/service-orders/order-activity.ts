import { photoSlotLabels } from './order-photos';
import { stageLabels } from './order-stages';

import { damageZoneLabels } from '@/shared';
import type {
  CustomerNotice,
  OrderLogNote,
  Photo,
  ServiceOrderIntake,
  ServiceOrderStatus,
  ServiceOrderStatusChange,
} from '@/types/entities';

export interface ActivityEntry {
  id: string;
  kind: 'status' | 'photo' | 'notice' | 'intake' | 'note';
  text: string;
  /** Who did it; null when the system does not record that (photos). */
  who: string | null;
  at: string;
  /** Only on a person's note: the note behind the entry and whether the viewer may change it. */
  note: { id: string; editedAt: string | null; canChange: boolean } | null;
}

/** Who is reading the log, to know which notes they may change. */
export interface LogViewer {
  userId: string;
  isOwner: boolean;
  canWrite: boolean;
}

interface ActivitySources {
  history: ServiceOrderStatusChange[];
  photos: Photo[];
  notices: CustomerNotice[];
  intake: ServiceOrderIntake | null;
  notes: OrderLogNote[];
  /** Missing on a closed order or for someone who only reads: nothing is changeable then. */
  viewer: LogViewer | null;
}

/** A delivered or cancelled order closes its log; mirrors the API's ORDER_LOG_CLOSED. */
export function isOrderLogOpen(status: ServiceOrderStatus): boolean {
  return status !== 'delivered' && status !== 'cancelled';
}

/** Its author or an owner changes a note; mirrors the API's LOG_NOTE_NOT_YOURS. */
export function canChangeLogNote(note: OrderLogNote, viewer: LogViewer | null): boolean {
  return Boolean(viewer?.canWrite && (viewer.isOwner || note.author?.id === viewer.userId));
}

/** "Foto agregada: Frente" for a guided shot, or the zone it was tagged with. */
function describePhoto(photo: Photo): string {
  if (photo.slot) {
    return `Foto agregada: ${photoSlotLabels[photo.slot]}`;
  }
  return photo.zone ? `Foto agregada: ${damageZoneLabels[photo.zone]}` : 'Foto agregada';
}

function describeStatus(status: ServiceOrderStatus): string {
  return status === 'cancelled' ? 'Cancelada' : stageLabels[status];
}

/**
 * What happened on the order, newest first: status changes, photos, notices sent, the
 * reception record and the notes people left. Items are not here because the API does not say
 * when one was added.
 */
export function buildActivity({
  history,
  photos,
  notices,
  intake,
  notes,
  viewer,
}: ActivitySources): ActivityEntry[] {
  const entries: ActivityEntry[] = [
    ...history.map((entry, index): ActivityEntry => ({
      id: `status-${String(index)}`,
      kind: 'status',
      text: entry.from === null ? 'Se abrió la orden' : `Pasó a ${describeStatus(entry.to)}`,
      who: entry.changedBy?.name ?? null,
      at: entry.at,
      note: null,
    })),
    ...photos.map((photo): ActivityEntry => ({
      id: `photo-${photo.id}`,
      kind: 'photo',
      text: describePhoto(photo),
      who: null,
      at: photo.createdAt,
      note: null,
    })),
    ...notices.map((notice): ActivityEntry => ({
      id: `notice-${notice.id}`,
      kind: 'notice',
      text: `Aviso de ${describeStatus(notice.status)} a ${notice.recipient}`,
      who: notice.sentBy?.name ?? (notice.trigger === 'auto' ? 'Automático' : null),
      at: notice.createdAt,
      note: null,
    })),
    ...notes.map((note): ActivityEntry => ({
      id: `note-${note.id}`,
      kind: 'note',
      text: note.text,
      who: note.author?.name ?? null,
      at: note.createdAt,
      note: { id: note.id, editedAt: note.editedAt, canChange: canChangeLogNote(note, viewer) },
    })),
  ];
  if (intake) {
    entries.push({
      id: 'intake',
      kind: 'intake',
      text: 'Se actualizó la recepción',
      who: intake.updatedBy?.name ?? null,
      at: intake.updatedAt,
      note: null,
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
