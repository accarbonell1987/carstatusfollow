import type { ServiceOrderStatus } from '@/types/entities';

/**
 * A reception that was written down opens as a summary to read, beside the photos; "Editar"
 * opens the form. With nothing written down yet there is no summary, so it opens as the form,
 * unless the vehicle already left.
 */
export function isReceptionCompact(status: ServiceOrderStatus, hasRecord: boolean): boolean {
  return hasRecord || status === 'delivered' || status === 'cancelled';
}
