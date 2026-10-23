/**
 * The team calls CarStatus makes to the core-platform IAM, with the caller's own access
 * token: the IAM decides who may see and change the organization's members, so CarStatus
 * asks as the person, never with its internal token.
 */
import { randomUUID } from 'node:crypto';

import type { DirectoryMember, DirectoryRole } from '../domain/team.js';
import { TeamAdminOnlyError, TeamMemberNotFoundError, TeamUnavailableError } from '../errors.js';

export interface TeamDirectory {
  listMembers(accessToken: string): Promise<DirectoryMember[]>;
  /** The roles of every product the tenant contracted; CarStatus picks its own. */
  listRoles(accessToken: string): Promise<DirectoryRole[]>;
  /** Replaces every product role the member holds. */
  setMemberRoles(accessToken: string, memberId: string, roleIds: string[]): Promise<void>;
}

interface MembersBody {
  items?: {
    id: string;
    email: string;
    fullName: string | null;
    role: string;
    status: string;
    productRoles?: DirectoryRole[];
  }[];
}

interface RolesBody {
  products?: { productId: string; roles?: DirectoryRole[] }[];
}

export function createIamTeamDirectory(iamUrl: string): TeamDirectory {
  const call = async (
    accessToken: string,
    path: string,
    init: { method?: string; body?: string; headers?: Record<string, string> } = {}
  ) => {
    const response = await fetch(new URL(path, iamUrl), {
      ...init,
      headers: { ...init.headers, Authorization: `Bearer ${accessToken}` },
    }).catch(() => {
      throw new TeamUnavailableError();
    });
    if (response.status === 403) {
      throw new TeamAdminOnlyError();
    }
    if (response.status === 404) {
      throw new TeamMemberNotFoundError();
    }
    if (!response.ok) {
      throw new TeamUnavailableError();
    }
    return response;
  };

  return {
    async listMembers(accessToken) {
      const body = (await (
        await call(accessToken, '/tenants/current/members')
      ).json()) as MembersBody;
      return (body.items ?? []).map((member) => ({
        id: member.id,
        email: member.email,
        fullName: member.fullName,
        tenantRole: member.role,
        status: member.status,
        productRoles: member.productRoles ?? [],
      }));
    },

    async listRoles(accessToken) {
      const body = (await (
        await call(accessToken, '/tenants/current/product-roles')
      ).json()) as RolesBody;
      return (body.products ?? []).flatMap((product) => product.roles ?? []);
    },

    async setMemberRoles(accessToken, memberId, roleIds) {
      await call(
        accessToken,
        `/tenants/current/members/${encodeURIComponent(memberId)}/product-roles`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
          body: JSON.stringify({ productRoleIds: roleIds }),
        }
      );
    },
  };
}
