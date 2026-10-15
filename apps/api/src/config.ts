import 'dotenv/config';

import { z } from 'zod';

const ConfigSchema = z.object({
  PORT: z.coerce.number().default(3011),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  CORS_ORIGIN: z.string().default('http://localhost:3021'),
  CARSTATUS_DATABASE_URL: z.string().min(1),
  // Short-lived access tokens limit the damage of a leaked token; the refresh token keeps
  // the shop staff signed in for a working month without retyping the password.
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
  // Photo storage: any S3-compatible store (MinIO, R2, S3). Without a bucket the API still
  // runs and photo calls answer PHOTO_STORAGE_UNAVAILABLE.
  STORAGE_ENDPOINT: z.string().url().optional(),
  // Where browsers reach the store, when it differs from where the API does (Docker).
  STORAGE_PUBLIC_ENDPOINT: z.string().url().optional(),
  STORAGE_REGION: z.string().default('us-east-1'),
  STORAGE_BUCKET: z.string().optional(),
  STORAGE_ACCESS_KEY_ID: z.string().optional(),
  STORAGE_SECRET_ACCESS_KEY: z.string().optional(),
  STORAGE_FORCE_PATH_STYLE: z
    .enum(['true', 'false'])
    .default('true')
    .transform((value) => value === 'true'),
  // Long enough to look through an order; short enough that a shared link stops working.
  STORAGE_URL_TTL_SECONDS: z.coerce.number().int().positive().default(3600),
});

export type Config = z.infer<typeof ConfigSchema>;

export const config = ConfigSchema.parse(process.env);
