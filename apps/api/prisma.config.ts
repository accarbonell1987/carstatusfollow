import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { config } from 'dotenv';
import { defineConfig, env } from 'prisma/config';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '.env') });

/**
 * The application owns its own database and connection variable, mirroring @core/payments.
 * Sharing DATABASE_URL with @core/database would put two migration histories in one
 * database, and the first `migrate dev` of either would try to drop the other's tables.
 */
export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: env('CARSTATUS_DATABASE_URL'),
  },
});
