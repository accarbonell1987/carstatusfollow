import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

interface TemplateBody {
  id: string;
  name: string;
  summary: string | null;
  stages: {
    title: string;
    customerNote: string | null;
    isExternal: boolean;
    estimatedAmount: number | null;
  }[];
}

const crankshaft = {
  name: ' Cigüeñal fundido ',
  summary: 'Desarmamos el motor, rectificamos el cigüeñal y lo volvemos a armar.',
  stages: [
    { title: 'Desarme', estimatedAmount: 80000 },
    { title: 'Rectificado', isExternal: true, customerNote: ' Lo hace la rectificadora. ' },
    { title: 'Armado y prueba' },
  ],
};

describe('repair template routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let desk: ApiCaller;

  beforeEach(async () => {
    testApp = await createTestApp();
    desk = await testApp.signInAs('desk@shop-1.test');
  });

  const create = async (caller: ApiCaller = desk, body: object = crankshaft) => {
    const { status, body: response } = await caller('POST', '/api/repair-templates', body);
    return { status, template: response.data as TemplateBody, error: response.error };
  };

  it('saves the stages in order, trimming text and filling defaults', async () => {
    const { status, template } = await create();

    expect(status).toBe(201);
    expect(template.name).toBe('Cigüeñal fundido');
    expect(template.stages).toEqual([
      { title: 'Desarme', customerNote: null, isExternal: false, estimatedAmount: 80000 },
      {
        title: 'Rectificado',
        customerNote: 'Lo hace la rectificadora.',
        isExternal: true,
        estimatedAmount: null,
      },
      { title: 'Armado y prueba', customerNote: null, isExternal: false, estimatedAmount: null },
    ]);
  });

  it('needs at least one stage and a name no other template has', async () => {
    expect((await create(desk, { ...crankshaft, stages: [] })).status).toBe(400);
    await create();

    const { status, error } = await create(desk, { ...crankshaft, name: 'CIGÜEÑAL FUNDIDO' });

    expect(status).toBe(409);
    expect(error?.code).toBe('REPAIR_TEMPLATE_NAME_TAKEN');
  });

  it('replaces the stages on update and keeps what was not sent', async () => {
    const { template } = await create();

    const { status, body } = await desk('PUT', `/api/repair-templates/${template.id}`, {
      stages: [{ title: 'Diagnóstico' }, { title: 'Desarme' }],
    });

    expect(status).toBe(200);
    const updated = body.data as TemplateBody;
    expect(updated.name).toBe('Cigüeñal fundido');
    expect(updated.summary).toBe(crankshaft.summary);
    expect(updated.stages.map((stage) => stage.title)).toEqual(['Diagnóstico', 'Desarme']);
  });

  it('lists by name and finds a template by a stage title', async () => {
    await create();
    await create(desk, { name: 'Caja de cambios', stages: [{ title: 'Desarme de la caja' }] });

    const all = await desk('GET', '/api/repair-templates?page=1&pageSize=10');
    const found = await desk('GET', '/api/repair-templates/filter?search=rectificado');

    const names = (page: { data?: unknown }) =>
      (page.data as { data: TemplateBody[] }).data.map((template) => template.name);
    expect(names(all.body)).toEqual(['Caja de cambios', 'Cigüeñal fundido']);
    expect(names(found.body)).toEqual(['Cigüeñal fundido']);
  });

  it('deletes a template', async () => {
    const { template } = await create();

    expect((await desk('DELETE', `/api/repair-templates/${template.id}`)).status).toBe(200);
    expect((await desk('GET', `/api/repair-templates/${template.id}`)).status).toBe(404);
  });

  it('lets mechanics read but not write, and keeps shops apart', async () => {
    const { template } = await create();
    const mechanic = await testApp.signInAs('mechanic@shop-1.test');
    const otherShop = await testApp.signInAs('owner@shop-2.test');

    expect((await mechanic('GET', `/api/repair-templates/${template.id}`)).status).toBe(200);
    expect((await create(mechanic, { ...crankshaft, name: 'Otra' })).status).toBe(403);
    expect((await mechanic('DELETE', `/api/repair-templates/${template.id}`)).status).toBe(403);
    expect((await otherShop('GET', `/api/repair-templates/${template.id}`)).status).toBe(404);
  });
});
