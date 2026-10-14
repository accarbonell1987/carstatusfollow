import { describe, expect, it } from 'vitest';

import { isSecretKey, REDACTED, redactSecrets } from './redaction';

describe('recognising a secret key', () => {
  it.each([
    'password',
    'signature',
    'x-simulated-signature',
    'apiKey',
    'api_key',
    'accessToken',
    'card_number',
    'cvv',
    'Authorization',
    'clientSecret',
  ])('flags %s', (key) => {
    expect(isSecretKey(key)).toBe(true);
  });

  it.each(['providerReference', 'amount', 'currency', 'status', 'eventId', 'occurredAt'])(
    'leaves %s alone',
    (key) => {
      expect(isSecretKey(key)).toBe(false);
    }
  );
});

describe('redacting a payload', () => {
  it('censors a secret and keeps everything else', () => {
    const result = redactSecrets({
      providerReference: 'sim_abc',
      amount: '150000',
      signature: 'deadbeefdeadbeef',
    }) as Record<string, unknown>;

    expect(result['providerReference']).toBe('sim_abc');
    expect(result['amount']).toBe('150000');
    expect(result['signature']).toBe(REDACTED);
  });

  it('censors rather than deletes, so the field is visibly hidden', () => {
    const result = redactSecrets({ token: 'live-token' }) as Record<string, unknown>;

    // A missing key reads as "the provider did not send it", which is a different fact.
    expect('token' in result).toBe(true);
    expect(result['token']).toBe(REDACTED);
  });

  it('reaches into nested objects', () => {
    const result = redactSecrets({
      event: { id: 'evt-1', headers: { authorization: 'Bearer live' } },
    }) as { event: { id: string; headers: Record<string, unknown> } };

    expect(result.event.id).toBe('evt-1');
    expect(result.event.headers['authorization']).toBe(REDACTED);
  });

  it('reaches into arrays', () => {
    const result = redactSecrets({
      attempts: [{ apiKey: 'one' }, { apiKey: 'two' }],
    }) as { attempts: Record<string, unknown>[] };

    expect(result.attempts.map((attempt) => attempt['apiKey'])).toEqual([REDACTED, REDACTED]);
  });

  it('does not mutate its input', () => {
    // The caller may still need the real value — verifying a signature needs the signature.
    const original = { signature: 'deadbeef' };

    redactSecrets(original);

    expect(original.signature).toBe('deadbeef');
  });

  it('passes primitives through untouched', () => {
    expect(redactSecrets('plain')).toBe('plain');
    expect(redactSecrets(42)).toBe(42);
    expect(redactSecrets(null)).toBeNull();
  });

  it('stops at a depth no honest payload reaches', () => {
    let deep: Record<string, unknown> = { secretless: 'bottom' };
    for (let level = 0; level < 20; level += 1) {
      deep = { nested: deep };
    }

    // Whatever it returns, it returns — the point is that it terminates.
    expect(() => redactSecrets(deep)).not.toThrow();
  });
});
