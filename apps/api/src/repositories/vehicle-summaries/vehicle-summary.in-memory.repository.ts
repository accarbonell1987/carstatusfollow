import type {
  NewVehicleSummary,
  StoredVehicleSummary,
  VehicleSummaryRepository,
} from './vehicle-summary.repository.js';

/** In-memory implementation for tests. */
export class VehicleSummaryInMemoryRepository implements VehicleSummaryRepository {
  readonly summaries: (StoredVehicleSummary & { shopId: string })[] = [];

  find(shopId: string, vehicleId: string): Promise<StoredVehicleSummary | null> {
    return Promise.resolve(
      this.summaries.find((row) => row.shopId === shopId && row.vehicleId === vehicleId) ?? null
    );
  }

  save(
    shopId: string,
    vehicleId: string,
    summary: NewVehicleSummary
  ): Promise<StoredVehicleSummary> {
    const index = this.summaries.findIndex((row) => row.vehicleId === vehicleId);
    const row = {
      id: `summary-${vehicleId}-${String(this.summaries.length + 1)}`,
      shopId,
      vehicleId,
      fingerprint: summary.fingerprint,
      text: summary.text,
      alerts: summary.alerts,
      audioKey: null,
      audioContentType: null,
      createdAt: new Date(),
    };
    if (index === -1) {
      this.summaries.push(row);
    } else {
      this.summaries[index] = row;
    }
    return Promise.resolve(row);
  }

  attachAudio(
    shopId: string,
    id: string,
    audio: { key: string; contentType: string }
  ): Promise<void> {
    const row = this.summaries.find((stored) => stored.shopId === shopId && stored.id === id);
    if (row) {
      row.audioKey = audio.key;
      row.audioContentType = audio.contentType;
    }
    return Promise.resolve();
  }
}
