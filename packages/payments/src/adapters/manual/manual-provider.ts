/**
 * The manual provider: bank transfer, QR, cash.
 *
 * There is no external gateway. The charge is registered, stays `pending`, and an operator
 * settles it from the back office. It sounds trivial and it is not: in practice this is how a
 * large share of sales actually get paid, and it is the adapter most likely to be the first
 * one in production.
 *
 * Its settlements still go through the module's state machine and are still recorded with the
 * operator who made them — a manual approval that leaves no trace of who approved it is worse
 * than no record at all.
 *
 * `refund` is deliberately not implemented. Money moves back by transfer, outside any system
 * this module can observe, and the port makes the method optional precisely so an adapter can
 * decline it honestly instead of pretending.
 */
import { UnsupportedOperationError } from '../../errors/payment-error';
import type {
  CreateChargeInput,
  CreateChargeResult,
  PaymentProvider,
  ProviderEvent,
  ProviderStatus,
  RawCallback,
} from '../../ports/payment-provider';

export const MANUAL_PROVIDER_NAME = 'manual';

export interface ManualProviderConfig {
  /**
   * Instructions the application shows the buyer — account number, QR, where to send proof.
   * Opaque to the module: it is carried, never parsed.
   */
  readonly instructionsUrl?: string;
}

export function createManualProvider(config: ManualProviderConfig = {}): PaymentProvider {
  return {
    name: MANUAL_PROVIDER_NAME,

    createCharge(input: CreateChargeInput): Promise<CreateChargeResult> {
      // The reference is the module's own id: there is no other side to ask for one.
      return Promise.resolve({
        providerReference: `manual_${input.intentId}`,
        // No redirection. The application shows payment instructions instead.
        redirectUrl: config.instructionsUrl ?? null,
      });
    },

    parseCallback(_raw: RawCallback): Promise<ProviderEvent> {
      // Nothing calls back: settlement arrives through `settleManually`, with an operator
      // attached. Accepting a callback here would create an unsigned path into approval.
      return Promise.reject(
        new UnsupportedOperationError(
          'The manual provider receives no callbacks. Settle the intent through the service, which records the operator.'
        )
      );
    },

    getStatus(providerReference: string): Promise<ProviderStatus> {
      // There is no external truth to consult. Reporting `pending` is the honest answer, and
      // the state machine discards it once an operator has already settled the charge.
      return Promise.reject(
        new UnsupportedOperationError(
          `The manual provider has no external status for "${providerReference}"; the module's own record is the only truth.`
        )
      );
    },
  };
}
