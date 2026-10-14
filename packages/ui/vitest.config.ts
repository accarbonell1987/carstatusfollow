import { createVitestConfig } from '@core/config/vitest';

export default createVitestConfig({
  environment: 'jsdom',
  // shadcn CLI output — regenerated, not hand-written, so not our coverage target.
  coverageExclude: ['src/components/ui/**'],
});
