import type {
  NewPortalGrant,
  NewPortalLink,
  PortalGrant,
  PortalSessionRecord,
  VehicleByCode,
} from '../../domain/portal.js';

/**
 * Links, sessions and sticker codes of the customer portal. Lookups by token or code take
 * no shop: the token or code is what tells which shop the caller belongs to.
 */
export interface PortalRepository {
  findVehicleByCode(code: string): Promise<VehicleByCode | null>;
  /** The vehicle's sticker code, setting `code` only if it has none yet. Null: no vehicle. */
  assignVehicleCode(shopId: string, vehicleId: string, code: string): Promise<string | null>;

  createLink(shopId: string, link: NewPortalLink): Promise<void>;
  findLinkByTokenHash(tokenHash: string): Promise<PortalGrant | null>;
  /** When the customer last asked for a link from the sticker page. */
  findLatestRequestAt(shopId: string, customerId: string): Promise<Date | null>;

  createSession(shopId: string, session: NewPortalGrant): Promise<void>;
  findSessionByTokenHash(tokenHash: string): Promise<PortalSessionRecord | null>;
  revokeSession(id: string, revokedAt: Date): Promise<void>;
}
