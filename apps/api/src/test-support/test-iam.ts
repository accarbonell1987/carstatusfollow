/**
 * A stand-in for the core-platform IAM in tests: a real RS256 key pair, so tokens go through
 * the same verifier production uses, and a JWKS built from its public half.
 */
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from 'jose';

import { createAccessTokenVerifier } from '../lib/iam-client.js';

export const TEST_IAM_ISSUER = 'https://iam.test';

export interface TestTokenClaims {
  sub: string;
  tenantUuid: string;
  tenantSlug: string;
  role?: string | undefined;
  productRoles?: Record<string, string[]> | undefined;
  email?: string | undefined;
  /** `null` signs a token with no `exp` at all. */
  expiresIn?: string | null | undefined;
  issuer?: string | undefined;
}

export async function createTestIam() {
  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const publicJwk = { ...(await exportJWK(publicKey)), kid: 'test-key', alg: 'RS256' };
  const keySet = createLocalJWKSet({ keys: [publicJwk] });
  let tokenCount = 0;

  const signAccessToken = (claims: TestTokenClaims) => {
    tokenCount += 1;
    const token = new SignJWT({
      tenant_uuid: claims.tenantUuid,
      tenant_id: claims.tenantSlug,
      role: claims.role ?? 'User',
      ...(claims.productRoles === undefined ? {} : { product_roles: claims.productRoles }),
      ...(claims.email === undefined ? {} : { email: claims.email }),
    })
      .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
      .setSubject(claims.sub)
      .setJti(`token-${String(tokenCount)}`)
      .setIssuer(claims.issuer ?? TEST_IAM_ISSUER)
      .setIssuedAt();
    if (claims.expiresIn !== null) {
      token.setExpirationTime(claims.expiresIn ?? '15m');
    }
    return token.sign(privateKey);
  };

  return {
    signAccessToken,
    verifyAccessToken: createAccessTokenVerifier({ keySet, issuer: TEST_IAM_ISSUER }),
  };
}
