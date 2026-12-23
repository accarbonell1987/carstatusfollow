import 'dotenv/config';

import { ConfigSchema } from './config-schema.js';

export type { Config } from './config-schema.js';

export const config = ConfigSchema.parse(process.env);
