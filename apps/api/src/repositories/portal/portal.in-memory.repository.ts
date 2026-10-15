import type {
  NewPortalGrant,
  NewPortalLink,
  PortalGrant,
  PortalSessionRecord,
  VehicleByCode,
} from '../../domain/portal.js';

import type { PortalRepository } from './portal.repository.js';

type StoredGrant = NewPortalGrant & { id: string; shopId: string; createdAt: Date };
type StoredLink = StoredGrant & Pick<NewPortalLink, 'requested'>;

/**
 * In-memory implementation for tests. Vehicles are looked up through `findVehicle`, as the
 * other in-memory repositories look up what the database would join.
 */
export class PortalInMemoryRepository implements PortalRepository {
  readonly vehicleCodes = new Map<string, { shopId: string; vehicleId: string }>();
  readonly links: StoredLink[] = [];
  readonly sessions: (StoredGrant & { revokedAt: Date | null })[] = [];
  private nextId = 1;

  constructor(
    private readonly findVehicle: (
      shopId: string,
      vehicleId: string
    ) => Omit<VehicleByCode, 'shopId' | 'vehicleId'> | undefined,
    private readonly now: () => Date = () => new Date()
  ) {}

  findVehicleByCode(code: string): Promise<VehicleByCode | null> {
    const entry = this.vehicleCodes.get(code);
    const vehicle = entry ? this.findVehicle(entry.shopId, entry.vehicleId) : undefined;
    return Promise.resolve(entry && vehicle ? { ...entry, ...vehicle } : null);
  }

  assignVehicleCode(shopId: string, vehicleId: string, code: string): Promise<string | null> {
    if (!this.findVehicle(shopId, vehicleId)) {
      return Promise.resolve(null);
    }
    const existing = [...this.vehicleCodes].find(
      ([, entry]) => entry.shopId === shopId && entry.vehicleId === vehicleId
    );
    if (existing) {
      return Promise.resolve(existing[0]);
    }
    this.vehicleCodes.set(code, { shopId, vehicleId });
    return Promise.resolve(code);
  }

  createLink(shopId: string, link: NewPortalLink): Promise<void> {
    this.links.push({ ...this.stored(shopId, link), requested: link.requested });
    return Promise.resolve();
  }

  findLinkByTokenHash(tokenHash: string): Promise<PortalGrant | null> {
    const link = this.links.find((stored) => stored.tokenHash === tokenHash);
    return Promise.resolve(link ? toGrant(link) : null);
  }

  findLatestRequestAt(shopId: string, customerId: string): Promise<Date | null> {
    const dates = this.links
      .filter((link) => link.shopId === shopId && link.customerId === customerId)
      .filter((link) => link.requested)
      .map((link) => link.createdAt.getTime());
    return Promise.resolve(dates.length > 0 ? new Date(Math.max(...dates)) : null);
  }

  createSession(shopId: string, session: NewPortalGrant): Promise<void> {
    this.sessions.push({ ...this.stored(shopId, session), revokedAt: null });
    return Promise.resolve();
  }

  findSessionByTokenHash(tokenHash: string): Promise<PortalSessionRecord | null> {
    const session = this.sessions.find((stored) => stored.tokenHash === tokenHash);
    return Promise.resolve(session ? { ...toGrant(session), revokedAt: session.revokedAt } : null);
  }

  revokeSession(id: string, revokedAt: Date): Promise<void> {
    const session = this.sessions.find((stored) => stored.id === id);
    if (session) {
      session.revokedAt = revokedAt;
    }
    return Promise.resolve();
  }

  private stored(shopId: string, grant: NewPortalGrant): StoredGrant {
    return { ...grant, id: `portal-${String(this.nextId++)}`, shopId, createdAt: this.now() };
  }
}

function toGrant({ id, shopId, customerId, expiresAt }: StoredGrant): PortalGrant {
  return { id, shopId, customerId, expiresAt };
}
