/**
 * Persistence backed by this module's own Prisma schema.
 *
 * The one thing this file exists to get right: a unique-constraint violation from PostgreSQL
 * becomes `DuplicateIdempotencyKeyError`. That mapping is what lets the service handle a race
 * by catching rather than by looking first — and looking first is the bug, because two
 * concurrent callers both pass the lookup.
 */

import type { PaymentStatus, TransitionSource } from '../domain/payment-status';
import type { PaymentEvent, PaymentEventKind, PaymentIntent, PaymentMetadata } from '../domain/types';
import { DuplicateIdempotencyKeyError, IntentNotFoundError } from '../errors/payment-error';

import type { NewEvent, NewIntent, PaymentRepository } from './payment-repository';

/**
 * The slice of the generated client this module uses.
 *
 * Declared structurally rather than importing `PrismaClient` so the package type-checks before
 * the client has been generated — a fresh checkout runs `db:generate` after install, and a
 * hard import would make the build depend on the order.
 */
export interface PaymentPrismaClient {
  paymentIntent: {
    create(args: { data: Record<string, unknown> }): Promise<Record<string, unknown>>;
    findUnique(args: { where: Record<string, unknown> }): Promise<Record<string, unknown> | null>;
    findFirst(args: { where: Record<string, unknown> }): Promise<Record<string, unknown> | null>;
    update(args: {
      where: Record<string, unknown>;
      data: Record<string, unknown>;
    }): Promise<Record<string, unknown>>;
  };
  paymentEvent: {
    create(args: { data: Record<string, unknown> }): Promise<Record<string, unknown>>;
    findMany(args: {
      where: Record<string, unknown>;
      orderBy: Record<string, unknown>;
    }): Promise<Record<string, unknown>[]>;
  };
}

/** PostgreSQL unique-violation, surfaced by Prisma as P2002. */
function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error).code === 'P2002'
  );
}

function toIntent(row: Record<string, unknown>): PaymentIntent {
  return {
    id: row['id'] as string,
    externalReference: row['externalReference'] as string,
    amount: row['amount'] as bigint,
    currency: row['currency'] as string,
    status: row['status'] as PaymentStatus,
    provider: row['provider'] as string,
    providerReference: (row['providerReference'] as string | null) ?? null,
    idempotencyKey: row['idempotencyKey'] as string,
    expiresAt: (row['expiresAt'] as Date | null) ?? null,
    metadata: (row['metadata'] as PaymentMetadata | null) ?? {},
    createdAt: row['createdAt'] as Date,
    updatedAt: row['updatedAt'] as Date,
  };
}

function toEvent(row: Record<string, unknown>): PaymentEvent {
  return {
    id: row['id'] as string,
    intentId: row['intentId'] as string,
    kind: row['kind'] as PaymentEventKind,
    fromStatus: row['fromStatus'] as PaymentStatus,
    toStatus: row['toStatus'] as PaymentStatus,
    source: row['source'] as TransitionSource,
    providerEventId: (row['providerEventId'] as string | null) ?? null,
    rawPayload: row['rawPayload'],
    occurredAt: row['occurredAt'] as Date,
  };
}

export function createPrismaPaymentRepository(prisma: PaymentPrismaClient): PaymentRepository {
  async function requireIntent(id: string): Promise<PaymentIntent> {
    const row = await prisma.paymentIntent.findUnique({ where: { id } });

    if (row === null) {
      throw new IntentNotFoundError(`No payment intent with id "${id}".`);
    }

    return toIntent(row);
  }

  return {
    async createIntent(input: NewIntent): Promise<PaymentIntent> {
      try {
        const row = await prisma.paymentIntent.create({
          data: {
            externalReference: input.externalReference,
            amount: input.amount,
            currency: input.currency,
            status: 'created',
            provider: input.provider,
            idempotencyKey: input.idempotencyKey,
            metadata: input.metadata,
            expiresAt: input.expiresAt,
          },
        });

        return toIntent(row);
      } catch (error) {
        // The index rejected it. The caller loads the existing intent; nothing pre-checked.
        if (isUniqueViolation(error)) {
          throw new DuplicateIdempotencyKeyError(input.idempotencyKey);
        }

        throw error;
      }
    },

    async findIntentById(id: string): Promise<PaymentIntent | null> {
      const row = await prisma.paymentIntent.findUnique({ where: { id } });

      return row === null ? null : toIntent(row);
    },

    async findIntentByIdempotencyKey(idempotencyKey: string): Promise<PaymentIntent | null> {
      const row = await prisma.paymentIntent.findUnique({ where: { idempotencyKey } });

      return row === null ? null : toIntent(row);
    },

    async findIntentByProviderReference(providerReference: string): Promise<PaymentIntent | null> {
      const row = await prisma.paymentIntent.findUnique({ where: { providerReference } });

      return row === null ? null : toIntent(row);
    },

    async attachProviderReference(id: string, providerReference: string): Promise<PaymentIntent> {
      await requireIntent(id);

      const row = await prisma.paymentIntent.update({ where: { id }, data: { providerReference } });

      return toIntent(row);
    },

    async updateStatus(id: string, status: PaymentStatus): Promise<PaymentIntent> {
      await requireIntent(id);

      const row = await prisma.paymentIntent.update({ where: { id }, data: { status } });

      return toIntent(row);
    },

    async appendEvent(input: NewEvent): Promise<PaymentEvent> {
      try {
        const row = await prisma.paymentEvent.create({
          data: {
            intentId: input.intentId,
            kind: input.kind,
            fromStatus: input.fromStatus,
            toStatus: input.toStatus,
            source: input.source,
            providerEventId: input.providerEventId,
            // Stored as given. Whatever put a secret in a provider payload has to strip it
            // before it reaches here — §8 keeps credentials in configuration for that reason.
            rawPayload: input.rawPayload,
            occurredAt: input.occurredAt,
          },
        });

        return toEvent(row);
      } catch (error) {
        // A redelivered callback: the composite index recognised it, no lookup involved.
        if (isUniqueViolation(error)) {
          throw new DuplicateIdempotencyKeyError(`${input.intentId}:${input.providerEventId ?? ''}`);
        }

        throw error;
      }
    },

    async listEvents(intentId: string): Promise<readonly PaymentEvent[]> {
      // Append-only: this reads, and nothing in this file updates or deletes an event row.
      const rows = await prisma.paymentEvent.findMany({
        where: { intentId },
        orderBy: { createdAt: 'asc' },
      });

      return rows.map(toEvent);
    },
  };
}
