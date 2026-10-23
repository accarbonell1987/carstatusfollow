import type { DirectoryMember, DirectoryRole } from '../domain/team.js';
import { TeamAdminOnlyError, TeamMemberNotFoundError } from '../errors.js';
import type { TeamDirectory } from '../lib/iam-team-client.js';

/**
 * The IAM's team endpoints for tests: one organization, answering only the tokens listed
 * in `adminTokens`, the way the IAM answers only its admin.
 */
export class InMemoryTeamDirectory implements TeamDirectory {
  readonly members: DirectoryMember[] = [];
  readonly roles: DirectoryRole[] = [];
  readonly adminTokens = new Set<string>();

  listMembers(accessToken: string): Promise<DirectoryMember[]> {
    this.assertAdmin(accessToken);
    return Promise.resolve(this.members.map((member) => ({ ...member })));
  }

  listRoles(accessToken: string): Promise<DirectoryRole[]> {
    this.assertAdmin(accessToken);
    return Promise.resolve([...this.roles]);
  }

  setMemberRoles(accessToken: string, memberId: string, roleIds: string[]): Promise<void> {
    this.assertAdmin(accessToken);
    const member = this.members.find((candidate) => candidate.id === memberId);
    if (!member) {
      throw new TeamMemberNotFoundError();
    }
    member.productRoles = this.roles.filter((role) => roleIds.includes(role.id));
    return Promise.resolve();
  }

  private assertAdmin(accessToken: string): void {
    if (!this.adminTokens.has(accessToken)) {
      throw new TeamAdminOnlyError();
    }
  }
}
