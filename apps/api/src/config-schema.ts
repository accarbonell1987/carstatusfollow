import { z } from 'zod';

import { findLanguageModel } from './domain/platform-ai.js';
import { DEFAULT_INTAKE_AUDIO_RETENTION_DAYS } from './domain/transcription.js';

/**
 * An optional setting left blank counts as unset. Docker Compose passes `${VAR:-}` as an empty
 * string, and `MAIL_SMTP_URL=` in an env file reads as "no SMTP", not as a malformed URL.
 */
const optional = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

const isLanguageModelId = (id: string) => findLanguageModel(id) !== null;

const LOOPBACK = /^https?:\/\/(localhost|127(?:\.\d{1,3}){3}|0\.0\.0\.0|\[::1?\])(?=[:/]|$)/i;

/**
 * The URLs a browser or an email client opens. Server-to-server ones (database, IAM, the
 * store's internal endpoint) are left out: loopback is legitimate there.
 */
const BROWSER_FACING = ['PORTAL_URL', 'PUBLIC_API_URL', 'STORAGE_PUBLIC_ENDPOINT'] as const;

export const ConfigSchema = z
  .object({
    PORT: z.coerce.number().default(3011),
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    // Baked into the image at build time (YYYY.MM.DD.N+sha7, docker/deploy-local.sh); /health
    // reports it so a deploy can be checked against what is actually running.
    APP_VERSION: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.string().default('dev')
    ),
    // One origin or several, comma-separated: the local Docker accepts both localhost and the
    // computer's LAN address so phones on the same Wi-Fi can use it.
    CORS_ORIGIN: z
      .string()
      .default('http://localhost:3021')
      .transform((value) =>
        value
          .split(',')
          .map((origin) => origin.trim())
          .filter((origin) => origin !== '')
      ),
    CARSTATUS_DATABASE_URL: z.string().min(1),
    // Sign-in is the core-platform IAM's. IAM_URL is where this API reaches it server to
    // server (its JWKS, /auth/me, entitlements); IAM_JWT_ISSUER must match the `iss` it signs.
    // No defaults: a localhost IAM that survives into a deploy rejects every request.
    IAM_URL: z.string().url(),
    IAM_JWT_ISSUER: z.string().min(1),
    // Photo storage: any S3-compatible store (MinIO, R2, S3). Without a bucket the API still
    // runs and photo calls answer PHOTO_STORAGE_UNAVAILABLE.
    STORAGE_ENDPOINT: optional(z.string().url()),
    // Where browsers reach the store, when it differs from where the API does (Docker).
    STORAGE_PUBLIC_ENDPOINT: optional(z.string().url()),
    STORAGE_REGION: z.string().default('us-east-1'),
    STORAGE_BUCKET: optional(z.string()),
    STORAGE_ACCESS_KEY_ID: optional(z.string()),
    STORAGE_SECRET_ACCESS_KEY: optional(z.string()),
    STORAGE_FORCE_PATH_STYLE: z
      .enum(['true', 'false'])
      .default('true')
      .transform((value) => value === 'true'),
    // Long enough to look through an order; short enough that a shared link stops working.
    STORAGE_URL_TTL_SECONDS: z.coerce.number().int().positive().default(3600),
    // Customer portal: links in emails and QR stickers point to the web app at this address.
    PORTAL_URL: z.string().url().default('http://localhost:3021'),
    // Where browsers and email clients reach this API from outside, with its /api prefix. Shop
    // logos are linked from here, so emails need it absolute and public (PUBLIC_URL/api behind Caddy).
    PUBLIC_API_URL: z.string().url().default('http://localhost:3011/api'),
    // A link lasts long enough to be opened from a chat a few days later.
    PORTAL_LINK_TTL_DAYS: z.coerce.number().int().positive().default(7),
    // Customers come back every few months; signing in again from email each time is friction.
    PORTAL_SESSION_TTL_DAYS: z.coerce.number().int().positive().default(90),
    // Email: any SMTP server (MailDev in development, on port 1025). Without it emails go to
    // the log and the rest of the API works.
    MAIL_SMTP_URL: optional(z.string().url()),
    MAIL_FROM: z.string().default('CarStatus <no-reply@carstatus.local>'),
    // Who reads the comments staff and customers send about CarStatus. Unset: they are only
    // stored, and read in Corehub's backoffice.
    FEEDBACK_EMAIL: optional(z.string().email()),
    // The assistant runs on CarStatus's own accounts (domain/platform-ai.ts): shops load no keys.
    // A task whose provider has no key is off for every shop; the rest of the API works.
    ANTHROPIC_API_KEY: optional(z.string().min(1)),
    OPENAI_API_KEY: optional(z.string().min(1)),
    DEEPSEEK_API_KEY: optional(z.string().min(1)),
    DEEPGRAM_API_KEY: optional(z.string().min(1)),
    // Which model does each text task, among the ones the evals cleared (LANGUAGE_MODELS).
    // Unset: Claude's.
    AI_RECEPTION_MODEL: optional(z.string().refine(isLanguageModelId, 'Not a known model')),
    AI_SUMMARY_MODEL: optional(z.string().refine(isLanguageModelId, 'Not a known model')),
    // Who turns speech into text for every microphone. Unset: OpenAI when its key is there,
    // else the phone's own dictation.
    AI_TRANSCRIPTION_PROVIDER: optional(z.enum(['openai', 'deepgram'])),
    AI_TRANSCRIPTION_MODEL: optional(z.string().min(1)),
    // Reception voice notes are kept this many days to listen to again; the transcript stays.
    INTAKE_AUDIO_RETENTION_DAYS: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.coerce.number().int().positive().default(DEFAULT_INTAKE_AUDIO_RETENTION_DAYS)
    ),
    // The local Docker runs the built image (NODE_ENV=production) on localhost on purpose, so it
    // opts out of the loopback check below. Nothing else should set it.
    ALLOW_LOOPBACK_URLS: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
    // Lets Corehub's SuperAdmin empty a pilot shop of what it recorded. Off unless a deploy
    // says so: it is meant for the development VPS, not for shops that pay.
    SHOP_RESET_ENABLED: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
    // Sign-in without the IAM, for the evaluation environment (scripts/evaluar.sh).
    TEST_SESSIONS_ENABLED: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
  })
  // Anyone who reaches the API can sign in as a test person (lib/test-sessions.ts), so
  // production refuses to start with them, whatever else it allows.
  .superRefine((cfg, ctx) => {
    if (cfg.NODE_ENV === 'production' && cfg.TEST_SESSIONS_ENABLED) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['TEST_SESSIONS_ENABLED'],
        message: 'test sessions are for scripts/evaluar.sh only, never in production',
      });
    }
  })
  // A development default that survives into production does not break startup: it breaks the
  // first click, in a customer's browser or inbox. So production refuses to start while a URL
  // a browser must reach still points at this machine.
  .superRefine((cfg, ctx) => {
    if (cfg.NODE_ENV !== 'production' || cfg.ALLOW_LOOPBACK_URLS) return;
    const refuse = (path: string, value: string) => {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [path],
        message: `points at localhost in production (${value}): set it to the public address, or ALLOW_LOOPBACK_URLS=true for a local Docker`,
      });
    };
    const loopbackOrigins = cfg.CORS_ORIGIN.filter((origin) => LOOPBACK.test(origin));
    if (loopbackOrigins.length > 0) refuse('CORS_ORIGIN', loopbackOrigins.join(','));
    for (const key of BROWSER_FACING) {
      const value = cfg[key];
      if (value !== undefined && LOOPBACK.test(value)) refuse(key, value);
    }
  });

export type Config = z.infer<typeof ConfigSchema>;
