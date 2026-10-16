import { beforeEach, describe, expect, it } from 'vitest';

import {
  STARTER_MAINTENANCE_RULES,
  STARTER_PART_NAMES,
  STARTER_REPAIR_TEMPLATES,
  STARTER_SERVICE_TYPES,
} from '../../domain/default-catalog.js';
import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

describe('starter catalog routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
  });

  it('previews, loads, and then has nothing left to add', async () => {
    const preview = await owner('GET', '/api/catalog/starter');
    const applied = await owner('POST', '/api/catalog/starter');
    const again = await owner('GET', '/api/catalog/starter');

    expect(preview.status).toBe(200);
    expect(preview.body.data).toEqual({
      serviceTypes: { added: STARTER_SERVICE_TYPES.length, skipped: 0 },
      parts: { added: STARTER_PART_NAMES.length, skipped: 0 },
      rules: { added: STARTER_MAINTENANCE_RULES.length, skipped: 0 },
      repairTemplates: { added: STARTER_REPAIR_TEMPLATES.length, skipped: 0 },
    });
    expect(applied.status).toBe(200);
    expect(applied.body.data).toEqual(preview.body.data);
    expect(again.body.data).toMatchObject({
      serviceTypes: { added: 0 },
      parts: { added: 0 },
      rules: { added: 0 },
      repairTemplates: { added: 0 },
    });
  });

  it('shows the loaded entries in the regular lists, plans switched off', async () => {
    await owner('POST', '/api/catalog/starter');

    const services = await owner('GET', '/api/service-types?pageSize=100');
    const rules = await owner('GET', '/api/maintenance-rules');

    expect((services.body.data as { total: number }).total).toBe(STARTER_SERVICE_TYPES.length);
    expect((rules.body.data as { active: boolean }[]).some((rule) => rule.active)).toBe(false);
  });

  it('shows the loaded repair templates with their stages', async () => {
    await owner('POST', '/api/catalog/starter');

    const templates = await owner('GET', '/api/repair-templates?pageSize=100');
    const { total, data } = templates.body.data as {
      total: number;
      data: { name: string; stages: { title: string; isExternal: boolean }[] }[];
    };
    const crankshaft = data.find((template) => template.name === 'Cigüeñal fundido');

    expect(total).toBe(STARTER_REPAIR_TEMPLATES.length);
    expect(crankshaft?.stages.map((stage) => stage.title)).toContain('Rectificación del cigüeñal');
    expect(crankshaft?.stages.some((stage) => stage.isExternal)).toBe(true);
  });

  it('is for the owner only', async () => {
    const desk = await testApp.signInAs('desk@shop-1.test');
    const mechanic = await testApp.signInAs('mechanic@shop-1.test');

    expect((await desk('GET', '/api/catalog/starter')).status).toBe(403);
    expect((await desk('POST', '/api/catalog/starter')).status).toBe(403);
    expect((await mechanic('POST', '/api/catalog/starter')).status).toBe(403);
  });

  it('loads into the signed-in shop only', async () => {
    await owner('POST', '/api/catalog/starter');
    const otherOwner = await testApp.signInAs('owner@shop-2.test');

    const preview = await otherOwner('GET', '/api/catalog/starter');

    expect(preview.body.data).toMatchObject({
      serviceTypes: { added: STARTER_SERVICE_TYPES.length, skipped: 0 },
    });
  });
});
