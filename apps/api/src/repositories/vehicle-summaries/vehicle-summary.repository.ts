import type { IntakeUsage } from '../../domain/intake-draft.js';

/** A summary as stored, with the history it read and its reading aloud, if any. */
export interface StoredVehicleSummary {
  id: string;
  vehicleId: string;
  fingerprint: string;
  text: string;
  alerts: string[];
  audioKey: string | null;
  audioContentType: string | null;
  createdAt: Date;
}

export interface NewVehicleSummary extends IntakeUsage {
  fingerprint: string;
  text: string;
  alerts: string[];
}

/** One summary per vehicle; every method takes the shop first. */
export interface VehicleSummaryRepository {
  find(shopId: string, vehicleId: string): Promise<StoredVehicleSummary | null>;
  /** Creates or replaces the vehicle's summary; a new text has no audio yet. */
  save(
    shopId: string,
    vehicleId: string,
    summary: NewVehicleSummary
  ): Promise<StoredVehicleSummary>;
  attachAudio(
    shopId: string,
    id: string,
    audio: { key: string; contentType: string }
  ): Promise<void>;
}
