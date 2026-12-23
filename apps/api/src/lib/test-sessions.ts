/**
 * Sign-in without the core-platform IAM, for scripts/evaluar.sh: a fixed set of people in two
 * shops, so an agent can use CarStatus and check that one shop never sees the other's data.
 * Only wired when TEST_SESSIONS_ENABLED=true, which the config refuses in production.
 *
 * A token is JWT-shaped so the web reads its `exp` like an IAM one:
 * base64url({"alg":"none"}).base64url({"sub":"<person>","exp":…}).test-session
 * It is not signed: anyone who can reach the API can be any of these people.
 */
import type { IamClaims, IamIdentity } from '../domain/auth.js';

const SIGNATURE = 'test-session';

/** Both shops in the evaluation environment; scripts/evaluar.sh seeds the first one by this tenant. */
export const TEST_SHOPS = {
  a: { tenantId: '00000000-0000-4000-8000-00000000000a', slug: 'taller-a', name: 'Taller A' },
  b: { tenantId: '00000000-0000-4000-8000-00000000000b', slug: 'taller-b', name: 'Taller B' },
} as const;

const person = (
  shop: keyof typeof TEST_SHOPS,
  iamUserId: string,
  name: string,
  tenantRole: 'TenantAdmin' | 'Member'
) => ({ shop: TEST_SHOPS[shop], iamUserId, name, tenantRole });

export const TEST_PEOPLE = {
  'owner-a': person('a', '00000000-0000-4000-8000-0000000000a1', 'Dueña A', 'TenantAdmin'),
  'front-desk-a': person('a', '00000000-0000-4000-8000-0000000000a2', 'Asesor A', 'Member'),
  'owner-b': person('b', '00000000-0000-4000-8000-0000000000b1', 'Dueño B', 'TenantAdmin'),
} as const;

type TestPerson = (typeof TEST_PEOPLE)[keyof typeof TEST_PEOPLE];

const emailOf = (key: string) => `${key}@test.carstatus.local`;

function findPerson(token: string): { key: string; person: TestPerson } | null {
  const [, payload, signature] = token.split('.');
  if (signature !== SIGNATURE || payload === undefined) {
    return null;
  }
  try {
    const { sub } = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { sub?: unknown };
    return typeof sub === 'string' && Object.hasOwn(TEST_PEOPLE, sub)
      ? { key: sub, person: TEST_PEOPLE[sub as keyof typeof TEST_PEOPLE] }
      : null;
  } catch {
    return null;
  }
}

export function verifyTestSession(token: string): Promise<IamClaims | null> {
  const found = findPerson(token);
  return Promise.resolve(
    found && {
      tokenId: `test-${found.key}`,
      iamUserId: found.person.iamUserId,
      tenantId: found.person.shop.tenantId,
      tenantSlug: found.person.shop.slug,
      tenantRole: found.person.tenantRole,
      productRoles: [],
      email: emailOf(found.key),
    }
  );
}

export function getTestIdentity(token: string): Promise<IamIdentity | null> {
  const found = findPerson(token);
  return Promise.resolve(
    found && { email: emailOf(found.key), name: found.person.name, tenantName: found.person.shop.name }
  );
}
