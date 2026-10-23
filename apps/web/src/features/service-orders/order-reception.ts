import { fuelLevelLabels } from '@/shared';
import type { ServiceOrderIntake } from '@/types/entities';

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
    damageCount: intake.priorDamage?.trim() ? 1 : 0,
  };
}
