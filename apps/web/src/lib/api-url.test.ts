import { describe, expect, it } from 'vitest';

import { resolveApiUrl } from './api-url';

describe('resolveApiUrl', () => {
  it('uses the address the page was opened with', () => {
    expect(resolveApiUrl('http://{host}:3011/api', '192.168.1.50')).toBe(
      'http://192.168.1.50:3011/api'
    );
    expect(resolveApiUrl('http://{host}:3011/api', 'localhost')).toBe('http://localhost:3011/api');
  });

  it('falls back to localhost outside the browser', () => {
    expect(resolveApiUrl('http://{host}:3011/api', undefined)).toBe('http://localhost:3011/api');
  });

  it('leaves a fixed address alone', () => {
    expect(resolveApiUrl('/api', 'carstatus.guay.pro')).toBe('/api');
  });
});
