/**
 * The calls CarStatus makes to the core-platform IAM: verifying its access tokens against
 * the published JWKS, and asking who a user is the first time CarStatus sees them.
 */
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { JWTPayload, JWTVerifyGetKey } from 'jose';

import { CARSTATUS_PRODUCT_ID } from '../domain/auth.js';
import type { IamClaims, IamIdentity } from '../domain/auth.js';

interface AccessTokenPayload extends JWTPayload {
  tenant_uuid?: unknown;
  tenant_id?: unknown;
  role?: unknown;
  product_roles?: unknown;
  email?: unknown;
}

export function createRemoteKeySet(iamUrl: string): JWTVerifyGetKey {
  return createRemoteJWKSet(new URL('/.well-known/jwks.json', iamUrl));
}

const isString = (value: unknown): value is string => typeof value === 'string' && value !== '';

/** Null for any token the IAM did not sign, that expired, or that lacks the claims we scope by. */
export function createAccessTokenVerifier({
  keySet,
  issuer,
}: {
  keySet: JWTVerifyGetKey;
  issuer: string;
}): (token: string) => Promise<IamClaims | null> {
  return async (token) => {
    const payload = await jwtVerify<AccessTokenPayload>(token, keySet, {
      issuer,
      algorithms: ['RS256'],
      // Without these a token missing exp would never expire.
      requiredClaims: ['exp', 'sub', 'jti'],
    }).then(
      (result) => result.payload,
      () => null
    );
    if (
      !payload ||
      !isString(payload.sub) ||
      !isString(payload.jti) ||
      !isString(payload.tenant_uuid) ||
      !isString(payload.tenant_id) ||
      !isString(payload.role)
    ) {
      return null;
    }
    const productRoles = (payload.product_roles ?? {}) as Record<string, unknown>;
    const carStatusRoles = productRoles[CARSTATUS_PRODUCT_ID];
    return {
      tokenId: payload.jti,
      iamUserId: payload.sub,
      tenantId: payload.tenant_uuid,
      tenantSlug: payload.tenant_id,
      tenantRole: payload.role,
      productRoles: Array.isArray(carStatusRoles) ? carStatusRoles.filter(isString) : [],
      email: isString(payload.email) ? payload.email : null,
    };
  };
}

interface MeResponse {
  user: { email: string; fullName: string };
  tenant: { name: string };
}

/** Null when the IAM rejects the token; a network failure throws. */
export function createIdentityFetcher(
  iamUrl: string
): (token: string) => Promise<IamIdentity | null> {
  return async (token) => {
    const response = await fetch(new URL('/auth/me', iamUrl), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      return null;
    }
    const me = (await response.json()) as MeResponse;
    return { email: me.user.email, name: me.user.fullName, tenantName: me.tenant.name };
  };
}
