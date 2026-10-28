import { describe, expect, it } from 'vitest';

import { S3PhotoStorage, stableSigning } from './s3-photo-storage.js';

const HOUR = 60 * 60 * 1000;

const storage = new S3PhotoStorage({
  endpoint: 'http://localhost:9000',
  publicEndpoint: undefined,
  region: 'us-east-1',
  bucket: 'carstatus-photos',
  accessKeyId: 'key',
  secretAccessKey: 'secret',
  forcePathStyle: true,
  urlTtlSeconds: 3600,
});

describe('stableSigning', () => {
  it('signs every moment of a six-hour window with its start', () => {
    const start = Date.UTC(2026, 9, 28, 12);

    expect(stableSigning(start + 10, 3600).signingDate).toEqual(new Date(start));
    expect(stableSigning(start + 6 * HOUR - 1, 3600).signingDate).toEqual(new Date(start));
    expect(stableSigning(start + 6 * HOUR, 3600).signingDate).toEqual(new Date(start + 6 * HOUR));
  });

  // Handed out at the end of the window, the link still has the whole TTL ahead.
  it('keeps a link valid for at least the TTL', () => {
    expect(stableSigning(0, 3600).expiresIn).toBe(6 * 60 * 60 + 3600);
  });
});

describe('S3PhotoStorage.urlFor', () => {
  // The same link lets the browser cache the thumbnail between screens.
  it('hands out the same link for the same file within a window', async () => {
    const first = await storage.urlFor('shops/s1/vehicles/v1/p1-thumb.jpg');
    const second = await storage.urlFor('shops/s1/vehicles/v1/p1-thumb.jpg');

    expect(second).toBe(first);
    expect(new URL(first).searchParams.get('response-cache-control')).toContain('immutable');
  });
});
