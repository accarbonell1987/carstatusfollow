/**
 * The analytics port (§10).
 *
 * The real telemetry sink does not exist yet — it arrives with the catalogue, writing to an
 * append-only table in the application's own database. This is the minimum surface the
 * payments module needs in the meantime, plus an implementation that does nothing.
 *
 * Defining it now rather than later is not ceremony: it keeps the module from growing a
 * direct dependency on whatever the sink turns out to be, which is the mistake that makes a
 * module unportable.
 *
 * **No personal data.** The module does not hold buyer details and must not start holding
 * them in order to report on itself.
 */
export const PAYMENT_ANALYTICS_EVENTS = [
  'payment_intent_created',
  'payment_redirected',
  'payment_callback_received',
  'payment_approved',
  'payment_rejected',
  'payment_expired',
  'payment_refunded',
] as const;

export type PaymentAnalyticsEventName = (typeof PAYMENT_ANALYTICS_EVENTS)[number];

export interface PaymentAnalyticsEvent {
  readonly name: PaymentAnalyticsEventName;
  readonly provider: string;
  readonly currency: string;
  /** Minor units, as everywhere else in this module. */
  readonly amount: bigint;
  /** Milliseconds from intent creation. Undefined on the creation event itself. */
  readonly durationMs?: number;
}

export interface PaymentAnalyticsPort {
  /**
   * Records one event.
   *
   * Implementations must not throw: a telemetry sink being down is not a reason to fail a
   * payment. The module calls this on paths that have already succeeded.
   */
  track(event: PaymentAnalyticsEvent): Promise<void> | void;
}

/**
 * The implementation used until the real sink exists.
 *
 * Empty on purpose rather than a console logger: a logger here would put payment amounts in
 * stdout, and the module has no way to know whether that stdout is being collected somewhere
 * it should not be.
 */
export function createNoopAnalytics(): PaymentAnalyticsPort {
  return {
    track(): void {
      // Intentionally empty. Replaced by the catalogue's telemetry adapter.
    },
  };
}
