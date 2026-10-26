import { fileURLToPath } from 'node:url';

import { createVitestConfig } from '@core/config/vitest';
import { mergeConfig } from 'vitest/config';

// The preset sets the suite; this app only adds its `@/` path alias so tests resolve imports
// the way Next.js does.
export default mergeConfig(createVitestConfig({ environment: 'node' }), {
  esbuild: { jsx: 'automatic' },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
});
