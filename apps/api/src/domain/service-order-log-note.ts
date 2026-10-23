import type { MembershipRole } from './auth.js';
import type { ServiceOrderStatus } from './service-order.js';

/** The longest note the log takes, like the order's own notes. */
export const MAX_LOG_NOTE_LENGTH = 2000;

/** A note someone left in the order's log: what they saw, said or decided. */
export interface ServiceOrderLogNote {
  id: string;
  /** Null once the person is no longer in the shop's records. */
  author: { id: string; name: string } | null;
  text: string;
  createdAt: Date;
  /** Set when the text changed after it was written. */
  editedAt: Date | null;
}

/** A delivered or cancelled order is closed: its log is read only. */
export function isLogOpen(status: ServiceOrderStatus): boolean {
  return status !== 'delivered' && status !== 'cancelled';
}

/** Only who wrote a note, or an owner, edits or deletes it. */
export function canChangeLogNote(
  note: Pick<ServiceOrderLogNote, 'author'>,
  userId: string,
  role: MembershipRole
): boolean {
  return role === 'owner' || note.author?.id === userId;
}
