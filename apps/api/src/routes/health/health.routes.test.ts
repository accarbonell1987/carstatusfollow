import { describe, expect, it } from 'vitest';

import { createTestApp } from '../../test-support/create-test-app.js';

import { createHealthRoutes } from './health.routes.js';

const VERSION = '2026.10.15.2+9bb7a9f';

describe('health routes', () => {
  it('reports the deployed version, so a deploy can check the new image is the one answering', async () => {
    const routes = createHealthRoutes({ version: VERSION });

    const response = await routes.request('/');
    const body = (await response.json()) as { status: string; version: string };

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ status: 'ok', version: VERSION });
  });

  it('reports the version on the readiness check too', async () => {
    const routes = createHealthRoutes({ version: VERSION });

    const response = await routes.request('/ready');
    const body = (await response.json()) as { status: string; version: string };

    expect(body).toMatchObject({ status: 'ready', version: VERSION });
  });

  it("answers 'dev' when the app is built without a version", async () => {
    const { app } = await createTestApp();

    const response = await app.request('/health');
    const body = (await response.json()) as { version: string };

    expect(body.version).toBe('dev');
  });
});
