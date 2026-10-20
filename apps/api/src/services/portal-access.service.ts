import { randomBytes } from 'node:crypto';

import {
  generateVehicleCode,
  normalizeVehicleCode,
  sameEmail,
  type PortalContext,
  type NewPortalLink,
  type PortalGrant,
  type PortalLinkShare,
} from '../domain/portal.js';
import type { ShopProfile } from '../domain/shop.js';
import type { PortalLinkSource } from '../domain/usage.js';
import { ModuleNotInPlanError, NotFoundError, PortalLinkInvalidError } from '../errors.js';
import { generateSessionToken, hashSessionToken } from '../lib/session-token.js';
import { portalLinkMessage, type Mailer } from '../mail/index.js';
import type { CustomerRepository } from '../repositories/customers/index.js';
import type { PortalRepository } from '../repositories/portal/index.js';
import type { ShopRepository } from '../repositories/shops/index.js';

import type { UsageService } from './usage.service.js';

interface PortalAccessDependencies {
  customers: Pick<CustomerRepository, 'findById'>;
  shops: Pick<ShopRepository, 'findProfile'>;
  mailer: Mailer;
  /** Whether the shop's plan includes the portal. Omitted: always. */
  isPortalEnabled?: ((shopId: string) => Promise<boolean>) | undefined;
  /** Usage metrics: who came back to the portal, and how they first got in. Omitted: none. */
  usage?: Pick<UsageService, 'trackActivity' | 'trackEvent'> | undefined;
}

export interface PortalAccessOptions {
  /** The web app's address; portal links and stickers point inside it. */
  portalUrl: string;
  linkTtlDays: number;
  sessionTtlDays: number;
  /** Injected so expiry rules can be tested without waiting. */
  now?: (() => Date) | undefined;
}

/** What the QR sticker page shows before the customer has signed in. */
export interface VehicleCodeSummary {
  shop: Pick<ShopProfile, 'name' | 'logoUrl'>;
  vehicle: { make: string; model: string };
  /** Whether asking for the link by email can work; otherwise the shop has to send it. */
  emailOnFile: boolean;
}

export interface PortalSessionToken {
  accessToken: string;
  expiresAt: Date;
}

const MS_PER_DAY = 86_400_000;
/** One email per customer per minute, however often someone presses the button. */
const LINK_REQUEST_INTERVAL_MS = 60_000;

/**
 * How customers get into the portal: a link by email or WhatsApp opens a session on their
 * device. Links and sessions are opaque tokens stored as hashes, like staff sessions.
 */
export class PortalAccessService {
  private readonly now: () => Date;

  constructor(
    private readonly repository: PortalRepository,
    private readonly dependencies: PortalAccessDependencies,
    private readonly options: PortalAccessOptions
  ) {
    this.now = options.now ?? (() => new Date());
  }

  async describeVehicleCode(code: string): Promise<VehicleCodeSummary> {
    const vehicle = await this.repository.findVehicleByCode(normalizeVehicleCode(code));
    const [shop, customer] = vehicle
      ? await Promise.all([
          this.dependencies.shops.findProfile(vehicle.shopId),
          this.dependencies.customers.findById(vehicle.shopId, vehicle.customerId),
        ])
      : [null, null];
    if (!vehicle || !shop) {
      throw new NotFoundError('Vehicle', code);
    }
    await this.assertPortalEnabled(vehicle.shopId);
    return {
      shop: { name: shop.name, logoUrl: shop.logoUrl },
      vehicle: { make: vehicle.make, model: vehicle.model },
      emailOnFile: Boolean(customer?.email),
    };
  }

  /**
   * Emails a link when the address matches the vehicle owner's. Answers the same either way,
   * so the page cannot be used to find out a customer's email.
   */
  async requestLink(code: string, email: string): Promise<void> {
    const vehicle = await this.repository.findVehicleByCode(normalizeVehicleCode(code));
    if (!vehicle) {
      return;
    }
    const { shopId, customerId } = vehicle;
    const [customer, shop, latestAt] = await Promise.all([
      this.dependencies.customers.findById(shopId, customerId),
      this.dependencies.shops.findProfile(shopId),
      this.repository.findLatestRequestAt(shopId, customerId),
    ]);
    if (!customer?.email || !shop || !sameEmail(customer.email, email)) {
      return;
    }
    if (!(await this.isPortalEnabled(shopId))) {
      return;
    }
    if (latestAt && this.now().getTime() - latestAt.getTime() < LINK_REQUEST_INTERVAL_MS) {
      return;
    }
    const link = await this.issueLink(shopId, customerId, { requested: true, source: 'qr' });
    await this.dependencies.mailer.send(
      portalLinkMessage(
        { shop, customerName: customer.name, portalUrl: link.url },
        { to: customer.email }
      )
    );
  }

  /**
   * A fresh link for one of the shop's customers, to send by WhatsApp or email. `source`
   * says who sends it: the shop by hand, or CarStatus's own emails.
   */
  async shareLink(
    shopId: string,
    customerId: string,
    source: Exclude<PortalLinkSource, 'qr'> = 'shop_link'
  ): Promise<PortalLinkShare> {
    if (!(await this.dependencies.customers.findById(shopId, customerId))) {
      throw new NotFoundError('Customer', customerId);
    }
    return this.issueLink(shopId, customerId, { requested: false, source });
  }

  /** `source` is the link's own `src` parameter, passed back by the web app; unknown values count as none. */
  async openSession(linkToken: string, source?: PortalLinkSource): Promise<PortalSessionToken> {
    const link = await this.repository.findLinkByTokenHash(hashSessionToken(linkToken));
    if (!link || this.hasExpired(link)) {
      throw new PortalLinkInvalidError();
    }
    await this.assertPortalEnabled(link.shopId);
    const accessToken = generateSessionToken();
    const expiresAt = this.daysFromNow(this.options.sessionTtlDays);
    await this.repository.createSession(link.shopId, {
      customerId: link.customerId,
      tokenHash: hashSessionToken(accessToken),
      expiresAt,
    });
    this.dependencies.usage?.trackEvent({
      shopId: link.shopId,
      actorKind: 'customer',
      actorId: link.customerId,
      name: 'portal_session_opened',
      source,
    });
    return { accessToken, expiresAt };
  }

  /**
   * Resolves a portal token to its customer, or null when it cannot be used. A shop whose
   * plan dropped the portal refuses it without ending it, so it works again on upgrading.
   */
  async authenticate(accessToken: string): Promise<PortalContext | null> {
    const session = await this.repository.findSessionByTokenHash(hashSessionToken(accessToken));
    if (!session || this.hasExpired(session) || session.revokedAt !== null) {
      return null;
    }
    await this.assertPortalEnabled(session.shopId);
    this.dependencies.usage?.trackActivity(session.shopId, 'customer', session.customerId);
    return { sessionId: session.id, shopId: session.shopId, customerId: session.customerId };
  }

  async signOut(context: PortalContext): Promise<void> {
    await this.repository.revokeSession(context.sessionId, this.now());
  }

  /** Where the vehicle's QR sticker points. The code is created the first time. */
  async stickerUrl(shopId: string, vehicleId: string): Promise<string> {
    const code = await this.repository.assignVehicleCode(
      shopId,
      vehicleId,
      generateVehicleCode(randomBytes)
    );
    if (!code) {
      throw new NotFoundError('Vehicle', vehicleId);
    }
    return `${this.options.portalUrl}/portal/v/${code}`;
  }

  private async issueLink(
    shopId: string,
    customerId: string,
    { requested, source }: Pick<NewPortalLink, 'requested'> & { source: PortalLinkSource }
  ): Promise<PortalLinkShare> {
    const token = generateSessionToken();
    const expiresAt = this.daysFromNow(this.options.linkTtlDays);
    await this.repository.createLink(shopId, {
      customerId,
      requested,
      tokenHash: hashSessionToken(token),
      expiresAt,
    });
    // `src` comes back when the link is opened, so sign-ins can be counted by where they came from.
    return { url: `${this.options.portalUrl}/portal/link/${token}?src=${source}`, expiresAt };
  }

  private async isPortalEnabled(shopId: string): Promise<boolean> {
    return (await this.dependencies.isPortalEnabled?.(shopId)) ?? true;
  }

  private async assertPortalEnabled(shopId: string): Promise<void> {
    if (!(await this.isPortalEnabled(shopId))) {
      throw new ModuleNotInPlanError('portal');
    }
  }

  private hasExpired({ expiresAt }: Pick<PortalGrant, 'expiresAt'>): boolean {
    return expiresAt.getTime() <= this.now().getTime();
  }

  private daysFromNow(days: number): Date {
    return new Date(this.now().getTime() + days * MS_PER_DAY);
  }
}
