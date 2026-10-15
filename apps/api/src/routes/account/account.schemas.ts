import { z } from '@hono/zod-openapi';

import { PasswordSchema } from '../staff/staff.schemas.js';

export const UpdateAccountSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    email: z.string().trim().email().max(320),
  })
  .partial()
  .openapi('UpdateAccount');

export const ChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: PasswordSchema,
  })
  .openapi('ChangePassword');

export const AccountResponseSchema = z
  .object({
    success: z.literal(true),
    data: z.object({ id: z.string(), name: z.string(), email: z.string() }),
  })
  .openapi('AccountResponse');

export const PasswordChangedResponseSchema = z
  .object({ success: z.literal(true), data: z.object({ passwordChanged: z.literal(true) }) })
  .openapi('PasswordChangedResponse');
