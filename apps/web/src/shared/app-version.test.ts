import { describe, expect, it } from 'vitest';

import { getAppVersion } from './app-version';

describe('getAppVersion', () => {
  it('shows the version a deploy baked in', () => {
    expect(getAppVersion('2026.10.15.2+9bb7a9f')).toBe('2026.10.15.2+9bb7a9f');
  });

  it("says 'dev' when the build had no version", () => {
    expect(getAppVersion(undefined)).toBe('dev');
    expect(getAppVersion('')).toBe('dev');
    expect(getAppVersion('  ')).toBe('dev');
  });
});
