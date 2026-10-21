import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { registerProduct } from './product-registration.js';

const manifest = { id: 'carstatus', name: 'CarStatus' };
const log = { info: vi.fn(), error: vi.fn() };
const sleep = vi.fn().mockResolvedValue(undefined);

const respond = (status: number, text = '') => ({
  ok: status < 300,
  status,
  text: () => Promise.resolve(text),
});

describe('registerProduct', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(respond(200));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env['INTERNAL_API_TOKEN'];
  });

  const register = (delaysMs: number[] = [1, 2]) =>
    registerProduct({
      iamUrl: 'http://iam:8080',
      manifest,
      webUrl: 'https://taller.example.com',
      delaysMs,
      sleep,
      log,
    });

  it('PUTs the manifest with the web URL and the internal token', async () => {
    process.env['INTERNAL_API_TOKEN'] = 'secret-1';

    expect(await register()).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      new URL('http://iam:8080/internal/products/carstatus/manifest'),
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-internal-token': 'secret-1' },
        body: JSON.stringify({ ...manifest, webUrl: 'https://taller.example.com' }),
      }
    );
  });

  it('retries while the IAM is unreachable or failing, then succeeds', async () => {
    fetchMock.mockRejectedValueOnce(new Error('ECONNREFUSED')).mockResolvedValueOnce(respond(502));

    expect(await register()).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(sleep).toHaveBeenNthCalledWith(1, 1);
    expect(sleep).toHaveBeenNthCalledWith(2, 2);
  });

  it('gives up at once when the IAM rejects the manifest', async () => {
    fetchMock.mockResolvedValue(respond(422, 'modules.0.parent'));

    expect(await register()).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(log.error).toHaveBeenCalledWith(expect.stringContaining('modules.0.parent'));
  });

  it('gives up after the last delay', async () => {
    fetchMock.mockRejectedValue(new Error('ECONNREFUSED'));

    expect(await register([1])).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
