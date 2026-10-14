/**
 * In-memory implementation, for tests and for running the module without a database.
 *
 * It emulates the two unique indexes the real schema declares, and throws the same error the
 * Prisma implementation maps `P2002` to. That is what lets the service be tested against the
 * same contract it meets in production: if this file let a duplicate through, the tests would
 * pass while the module double-charged.
 */
import type { PaymentStatus } from '../domain/payment-status';
import type { PaymentEvent, PaymentIntent } from '../domain/types';
import { DuplicateIdempotencyKeyError, IntentNotFoundError } from '../errors/payment-error';


import type { NewEvent, NewIntent, PaymentRepository } from './payment-repository';

interface Clock {
  now(): Date;
}

const systemClock: Clock = { now: () => new Date() };

export interface InMemoryRepositoryOptions {
  /** Injectable so tests can make timestamps deterministic. */
  readonly clock?: Clock;
  readonly generateId?: () => string;
}

export function createInMemoryPaymentRepository(
  options: InMemoryRepositoryOptions = {}
): PaymentRepository & { readonly intents: readonly PaymentIntent[] } {
  const clock = options.clock ?? systemClock;
  const generateId = options.generateId ?? ((): string => crypto.randomUUID());

  const intents = new Map<string, PaymentIntent>();
  const events: PaymentEvent[] = [];

  /** Emulates `@@unique([intentId, providerEventId])`. */
  const eventUniqueKeys = new Set<string>();
  /** Emulates `@unique` on `idempotencyKey`. */
  const idempotencyKeys = new Set<string>();

  function requireIntent(id: string): PaymentIntent {
    const intent = intents.get(id);

    if (intent === undefined) {
      throw new IntentNotFoundError(`No payment intent with id "${id}".`);
    }

    return intent;
  }

  return {
    get intents(): readonly PaymentIntent[] {
      return [...intents.values()];
    },

    createIntent(input: NewIntent): Promise<PaymentIntent> {
      // The constraint rejects the write; nothing looked first.
      if (idempotencyKeys.has(input.idempotencyKey)) {
        return Promise.reject(new DuplicateIdempotencyKeyError(input.idempotencyKey));
      }

      idempotencyKeys.add(input.idempotencyKey);

      const now = clock.now();
      const intent: PaymentIntent = {
        id: generateId(),
        externalReference: input.externalReference,
        amount: input.amount,
        currency: input.currency,
        status: 'created',
        provider: input.provider,
        providerReference: null,
        idempotencyKey: input.idempotencyKey,
        expiresAt: input.expiresAt,
        metadata: input.metadata,
        createdAt: now,
        updatedAt: now,
      };

      intents.set(intent.id, intent);

      return Promise.resolve(intent);
    },

    findIntentById(id: string): Promise<PaymentIntent | null> {
      return Promise.resolve(intents.get(id) ?? null);
    },

    findIntentByIdempotencyKey(idempotencyKey: string): Promise<PaymentIntent | null> {
      const found = [...intents.values()].find((intent) => intent.idempotencyKey === idempotencyKey);

      return Promise.resolve(found ?? null);
    },

    findIntentByProviderReference(providerReference: string): Promise<PaymentIntent | null> {
      const found = [...intents.values()].find((intent) => intent.providerReference === providerReference);

      return Promise.resolve(found ?? null);
    },

    attachProviderReference(id: string, providerReference: string): Promise<PaymentIntent> {
      const current = requireIntent(id);
      const updated: PaymentIntent = { ...current, providerReference, updatedAt: clock.now() };

      intents.set(id, updated);

      return Promise.resolve(updated);
    },

    updateStatus(id: string, status: PaymentStatus): Promise<PaymentIntent> {
      const current = requireIntent(id);
      const updated: PaymentIntent = { ...current, status, updatedAt: clock.now() };

      intents.set(id, updated);

      return Promise.resolve(updated);
    },

    appendEvent(input: NewEvent): Promise<PaymentEvent> {
      if (input.providerEventId !== null) {
        const uniqueKey = `${input.intentId}:${input.providerEventId}`;

        if (eventUniqueKeys.has(uniqueKey)) {
          return Promise.reject(new DuplicateIdempotencyKeyError(uniqueKey));
        }

        eventUniqueKeys.add(uniqueKey);
      }

      const event: PaymentEvent = {
        id: generateId(),
        intentId: input.intentId,
        kind: input.kind,
        fromStatus: input.fromStatus,
        toStatus: input.toStatus,
        source: input.source,
        providerEventId: input.providerEventId,
        rawPayload: input.rawPayload,
        occurredAt: input.occurredAt,
      };

      events.push(event);

      return Promise.resolve(event);
    },

    listEvents(intentId: string): Promise<readonly PaymentEvent[]> {
      return Promise.resolve(events.filter((event) => event.intentId === intentId));
    },
  };
}
