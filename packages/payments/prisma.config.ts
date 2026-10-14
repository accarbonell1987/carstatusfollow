import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { config } from "dotenv";
import { defineConfig, env } from "prisma/config";

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, ".env") });

/**
 * A separate connection variable from the application's on purpose.
 *
 * One schema per service means this module's tables are a bounded context, not a slice of a
 * shared database. Sharing `DATABASE_URL` would make it trivially easy to point both at the
 * same database and then, one migration later, at the same tables.
 */
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: env("PAYMENTS_DATABASE_URL"),
  },
});
