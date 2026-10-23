import { fuelLevelLabels } from '@/shared';
import type { ServiceOrderIntake, ServiceOrderStatus } from '@/types/entities';

export interface ReceptionSummary {
  isRecorded: boolean;
  fuelLabel: string | null;
  lightsCount: number;
  damageCount: number;
}

/** The three numbers the order's side rail shows about how the vehicle came in. */
export function summarizeReception(intake: ServiceOrderIntake | null): ReceptionSummary {
  if (!intake) {
    return { isRecorded: false, fuelLabel: null, lightsCount: 0, damageCount: 0 };
  }
  return {
    isRecorded: true,
    fuelLabel: intake.fuelLevel ? fuelLevelLabels[intake.fuelLevel] : null,
    lightsCount: intake.warningLights.length,
    damageCount:
      intake.damageZones.length > 0
        ? intake.damageZones.length
        : intake.priorDamage?.trim()
          ? 1
          : 0,
  };
}

/**
 * Once the vehicle is past reception the card opens as a summary to read, not a form to fill;
 * with nothing written down yet there is no summary to show, so it opens as the form.
 */
export function isReceptionCompact(status: ServiceOrderStatus, hasRecord: boolean): boolean {
  return status !== 'received' && hasRecord;
}
