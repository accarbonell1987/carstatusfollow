import { z } from 'zod';

const LOOPBACK = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?=[:/]|$)/i;

export const ConfigSchema = z
  .object({
    PORT: z.coerce.number().default(3005),
    DATA_SOURCE: z.enum(['memory', 'file', 'prisma']).default('memory'),
    DATA_DIR: z.string().default('./data'),
    DATABASE_URL: z.string().optional(),
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    CORS_ORIGIN: z.string().default('*'),
  })
  // A development default that survives into production does not break startup: it
  // breaks the first request a real browser makes. URLs a browser must match are
  // refused in production while they still point at loopback. Server-to-server URLs
  // (DATABASE_URL) are not checked: loopback is legitimate there.
  .superRefine((cfg, ctx) => {
    if (cfg.NODE_ENV !== 'production') return;
    if (LOOPBACK.test(cfg.CORS_ORIGIN)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['CORS_ORIGIN'],
        message: `points at localhost in production (${cfg.CORS_ORIGIN}): set it to the web app's public origin`,
      });
    }
  });

export type Config = z.infer<typeof ConfigSchema>;

export const config = ConfigSchema.parse(process.env);
