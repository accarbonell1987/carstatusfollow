/**
 * The provider port.
 *
 * Narrow on purpose: every method added here has to be implemented in every adapter, so the
 * cost of a new method is paid as many times as there are providers.
 *
 * What an adapter must respect:
 *  - It never touches the database. It translates between the provider and this vocabulary.
 *  - It never decides a transition. It reports a normalised fact; the module applies the
 *    state machine.
 *  - It throws this module's typed errors, never a raw HTTP or SDK error.
 *  - It is stateless. Built from its configuration, instantiable at any time.
 */
import type { PaymentMetadata } from '../domain/types';

export interface CreateChargeInput {
  /** The module's own identifier, so the provider can echo it back. */
  readonly intentId: string;
  /** Opaque to the module and to the provider alike. */
  readonly externalReference: string;
  readonly amount: bigint;
  readonly currency: string;
  readonly metadata: PaymentMetadata;
  readonly expiresAt: Date | null;
}

export interface CreateChargeResult {
  /** The identifier on the provider's side. */
  readonly providerReference: string;
  /**
   * Where to send the buyer. `null` for providers that need no redirection — `manual` is
   * the case that exists today.
   */
  readonly redirectUrl: string | null;
}

/**
 * An inbound callback exactly as it arrived.
 *
 * Headers are carried separately because that is where signatures live, and the signature is
 * the only reason to trust anything in the body.
 */
export interface RawCallback {
  readonly headers: Readonly<Record<string, string | undefined>>;
  readonly body: unknown;
  readonly receivedAt: Date;
}

/**
 * A fact reported by the provider, already verified and normalised.
 *
 * Deliberately not a decision. `status` is what the provider says happened, not what the
 * intent becomes — the module compares it against the current state and the amount before
 * anything moves.
 */
export interface ProviderEvent {
  readonly providerReference: string;
  /**
   * The provider's identifier for this event, when it supplies one. It is what makes a
   * redelivery recognisable; adapters whose provider has none should derive a stable value
   * from the payload rather than inventing a random one.
   */
  readonly providerEventId: string | null;
  readonly status: 'pending' | 'approved' | 'rejected' | 'expired' | 'refunded' | 'partially_refunded';
  /** What the provider says is being moved. Compared against the intent before approving. */
  readonly amount: bigint;
  readonly currency: string;
  readonly occurredAt: Date;
  /** The raw payload, kept so it can be persisted before being acted on. */
  readonly raw: unknown;
}

export interface ProviderStatus {
  readonly providerReference: string;
  readonly status: ProviderEvent['status'];
  readonly amount: bigint;
  readonly currency: string;
}

export interface RefundInput {
  readonly providerReference: string;
  readonly amount: bigint;
  readonly currency: string;
}

export interface PaymentProvider {
  readonly name: string;

  /** Creates the charge on the provider's side. Returns where to send the buyer. */
  createCharge(input: CreateChargeInput): Promise<CreateChargeResult>;

  /** Verifies the signature and normalises the event. Decides nothing. */
  parseCallback(raw: RawCallback): Promise<ProviderEvent>;

  /**
   * Asks the provider what actually happened.
   *
   * This is the source of truth when in doubt, and §5 requires it before an amount is
   * approved: the signature proves where the message came from, the query proves the amount.
   */
  getStatus(providerReference: string): Promise<ProviderStatus>;

  /** Optional: not every provider supports it. */
  refund?(input: RefundInput): Promise<ProviderEvent>;
}
