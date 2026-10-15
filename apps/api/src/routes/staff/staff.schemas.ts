import { z } from '@hono/zod-openapi';

import type { StaffMember } from '../../domain/staff.js';

export const RoleSchema = z.enum(['owner', 'front_desk', 'mechanic']).openapi('MembershipRole');

/** Same floor as the seed's owner password. */
export const PasswordSchema = z.string().min(8).max(200).openapi({ example: 'una-clave-larga' });

export const StaffMemberSchema = z
  .object({
    id: z.string().openapi({ description: "The user's id" }),
    name: z.string().openapi({ example: 'Juan Pérez' }),
    email: z.string().openapi({ example: 'juan@example.com' }),
    role: RoleSchema,
    hasOtherShops: z.boolean().openapi({
      description:
        'The account also belongs to another shop: its password cannot be reset from here',
    }),
  })
  .openapi('StaffMember');

export const CreateStaffMemberSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    email: z.string().trim().email().max(320),
    role: RoleSchema,
    password: PasswordSchema.openapi({
      description:
        'Initial password. Ignored when the email already has an account in another shop',
    }),
  })
  .openapi('CreateStaffMember');

export const UpdateStaffMemberSchema = z.object({ role: RoleSchema }).openapi('UpdateStaffMember');

export const ResetPasswordSchema = z
  .object({ password: PasswordSchema })
  .openapi('ResetStaffPassword');

export const StaffMemberResponseSchema = z
  .object({ success: z.literal(true), data: StaffMemberSchema })
  .openapi('StaffMemberResponse');

export const StaffListResponseSchema = z
  .object({ success: z.literal(true), data: z.array(StaffMemberSchema) })
  .openapi('StaffListResponse');

export const PasswordResetResponseSchema = z
  .object({ success: z.literal(true), data: z.object({ passwordReset: z.literal(true) }) })
  .openapi('PasswordResetResponse');

export function toStaffMemberDto(member: StaffMember): z.infer<typeof StaffMemberSchema> {
  return { ...member };
}
