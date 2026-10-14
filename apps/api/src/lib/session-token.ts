import { createHash, randomBytes } from 'node:crypto';

/** 256 bits of randomness, URL-safe so it travels in headers and JSON unescaped. */
export function generateSessionToken(): string {
  return randomBytes(32).toString('base64url');
}

/**
 * Tokens are stored only as SHA-256 hashes. A fast hash is enough here because the token
 * is high-entropy random data, unlike a password.
 */
export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
