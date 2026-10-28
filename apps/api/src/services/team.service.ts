import type { MembershipRole } from '../domain/auth.js';
import {
  isCarStatusRole,
  toTeamMember,
  withCarStatusRole,
  type TeamMember,
} from '../domain/team.js';
import {
  TeamAdminRoleFixedError,
  TeamMemberNotFoundError,
  TeamRoleMissingError,
} from '../errors.js';
import type { TeamDirectory } from '../lib/iam-team-client.js';
import type { AuthRepository } from '../repositories/auth/index.js';

/**
 * The organization's people and their CarStatus role. Inviting and removing people stays in
 * Corehub; here the admin only picks owner or front desk. A change counts from the next time
 * the person opens CarStatus, when the hub hands them a fresh token.
 */
export class TeamService {
  constructor(
    private readonly directory: TeamDirectory,
    private readonly seats?: Pick<AuthRepository, 'removeMembersExcept'> | undefined
  ) {}

  /**
   * Also frees the plan seats of people who left the organization or were suspended in
   * Corehub: the IAM tells nobody when that happens, and this is the list it answers with.
   */
  async list(accessToken: string, shopId: string): Promise<TeamMember[]> {
    const members = (await this.directory.listMembers(accessToken)).map(toTeamMember);
    await this.seats?.removeMembersExcept(
      shopId,
      members.filter((member) => member.status !== 'suspended').map((member) => member.id)
    );
    return members;
  }

  /** Null takes the CarStatus role away, which signs the person in as front desk. */
  async setRole(
    accessToken: string,
    memberId: string,
    role: MembershipRole | null
  ): Promise<TeamMember> {
    const [members, roles] = await Promise.all([
      this.directory.listMembers(accessToken),
      this.directory.listRoles(accessToken),
    ]);
    const member = members.find((candidate) => candidate.id === memberId);
    if (!member) {
      throw new TeamMemberNotFoundError();
    }
    if (toTeamMember(member).isAdmin) {
      throw new TeamAdminRoleFixedError();
    }
    const roleId = role
      ? roles.find((candidate) => isCarStatusRole(candidate) && candidate.key === role)?.id
      : null;
    if (roleId === undefined) {
      throw new TeamRoleMissingError(role ?? '');
    }
    await this.directory.setMemberRoles(
      accessToken,
      memberId,
      withCarStatusRole(member.productRoles, roleId)
    );
    return { ...toTeamMember(member), role };
  }
}
