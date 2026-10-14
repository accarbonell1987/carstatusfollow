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
});

export type Config = z.infer<typeof ConfigSchema>;

export const config = ConfigSchema.parse(process.env);
