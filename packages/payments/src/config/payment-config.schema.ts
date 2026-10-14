/**
 * Module configuration (§8).
 *
 * Validated with Zod and evaluated at startup, so a missing credential stops the process
 * instead of surfacing at the first real charge (R11).
 *
 * Secrets live here and must never reach a log. The event table stores the provider's
 * payload, so anything that could carry a credential is the caller's responsibility to strip
 * before it is persisted — this schema keeps secrets in configuration, where they can be
 * redacted in one place.
 */
import { z } from 'zod';

import { PaymentConfigurationError } from '../errors/payment-error';

/** Retry policy for the operations the port marks retryable. */
const RetryPolicySchema = z
  .object({
    maxAttempts: z.number().int().min(1).max(10).default(3),
    initialDelayMs: z.number().int().min(0).default(250),
    /** Multiplier between attempts. 1 means a fixed delay. */
    backoffFactor: z.number().min(1).default(2),
  })
  .strict();

const SimulatedConfigSchema = z
  .object({
    provider: z.literal('simulated'),
    signingSecret: z.string().min(16, 'a signing secret shorter than 16 characters is not a secret'),
    checkoutBaseUrl: z.string().url().optional(),
    callbackToleranceMs: z.number().int().min(1000).default(5 * 60 * 1000),
  })
  .strict();

const ManualConfigSchema = z
  .object({
    provider: z.literal('manual'),
    instructionsUrl: z.string().url().optional(),
  })
  .strict();

export const PaymentConfigSchema = z
  .object({
    /** Which adapter is active. Adding a provider adds a variant here and an adapter, nothing else. */
    active: z.discriminatedUnion('provider', [SimulatedConfigSchema, ManualConfigSchema]),
    /** ISO 4217. No default is assumed: assuming a currency is the bug §3 warns about. */
    defaultCurrency: z.string().length(3),
    /** How long an unresolved intent stays valid. */
    defaultExpiryMs: z.number().int().min(60_000).default(30 * 60 * 1000),
    retry: RetryPolicySchema.default({}),
  })
  .strict();

export type PaymentConfig = z.infer<typeof PaymentConfigSchema>;

/**
 * Parses configuration, failing loudly.
 *
 * Errors name every offending path so the message points at what to fix rather than saying
 * the configuration is invalid.
 */
export function parsePaymentConfig(raw: unknown): PaymentConfig {
  const result = PaymentConfigSchema.safeParse(raw);

  if (!result.success) {
    const detail = result.error.issues
      .map((issue) => `  - ${issue.path.length > 0 ? issue.path.join('.') : '(root)'}: ${issue.message}`)
      .join('\n');

    throw new PaymentConfigurationError(`Payment configuration is invalid:\n${detail}`);
  }

  return result.data;
}
