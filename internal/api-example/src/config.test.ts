import { describe, expect, it } from 'vitest';

import { ConfigSchema } from './config.js';

describe('ConfigSchema', () => {
  it.each(['http://localhost:3004', 'http://127.0.0.1:3004', 'http://[::1]:3004'])(
    'refuses CORS_ORIGIN=%s in production',
    (origin) => {
      const result = ConfigSchema.safeParse({ NODE_ENV: 'production', CORS_ORIGIN: origin });

      expect(result.success).toBe(false);
      expect(result.error?.issues.map((issue) => issue.path.join('.'))).toEqual(['CORS_ORIGIN']);
    }
  );

  it.each(['https://app.example.com', '*', 'https://localhost.example.com'])(
    'accepts CORS_ORIGIN=%s in production',
    (origin) => {
      expect(ConfigSchema.safeParse({ NODE_ENV: 'production', CORS_ORIGIN: origin }).success).toBe(
        true
      );
    }
  );

  it('keeps the localhost origin in development', () => {
    const result = ConfigSchema.safeParse({ CORS_ORIGIN: 'http://localhost:3004' });

    expect(result.success).toBe(true);
  });
});
