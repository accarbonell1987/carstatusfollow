import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

interface RepairBody {
  id: string;
  stages: { id: string; order: { id: string } | null }[];
}

describe('repair stage emails', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let repair: RepairBody;

  const idOf = (body: { data?: unknown }) => (body.data as { id: string }).id;

  /** Opens the stage's order and returns a function that moves its status. */
  const openStageOrder = async (index: number, unitPrice = 10000) => {
    const stageId = repair.stages[index]?.id ?? '';
    const opened = await owner('POST', `/api/repair-jobs/${repair.id}/stages/${stageId}/order`, {});
    const orderId = (opened.body.data as RepairBody).stages[index]?.order?.id ?? '';
    await owner('POST', `/api/service-orders/${orderId}/items`, {
      kind: 'labor',
      description: 'Mano de obra',
      quantity: 1,
      unitPrice,
    });
    return (status: string) => owner('POST', `/api/service-orders/${orderId}/status`, { status });
  };

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
    const customer = await owner('POST', '/api/customers', {
      name: 'Ana Pérez',
      email: 'ana@example.com',
    });
    const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId: idOf(customer.body),
      make: 'Fiat',
      model: 'Cronos',
      plate: 'AB123CD',
    });
    const created = await owner('POST', '/api/repair-jobs', {
      vehicleId: idOf(vehicle.body),
      title: 'Motor: cigüeñal fundido',
      stages: [
        { title: 'Desarme' },
        { title: 'Rectificado', isExternal: true },
        { title: 'Armado' },
      ],
    });
    repair = created.body.data as RepairBody;
  });

  it('tells the customer where the repair stands instead of sending the plain order email', async () => {
    const moveTo = await openStageOrder(0);

    await moveTo('in_progress');
    await moveTo('finished');

    const [started, finished] = testApp.mailer.sent;
    expect(testApp.mailer.sent).toHaveLength(2);
    expect(started?.subject).toBe(
      'Empezamos una etapa de la reparación de tu Fiat Cronos · Taller shop-1'
    );
    expect(started?.text).toContain('Empezamos la etapa 1 de 3: Desarme.');
    expect(finished?.subject).toBe('Avanza la reparación de tu Fiat Cronos · Taller shop-1');
    expect(finished?.text).toContain('Terminamos la etapa 1 de 3: Desarme.');
    expect(finished?.text).toContain('Van 1 de 3 etapas hechas.');
    expect(finished?.text).toContain('Sigue: Rectificado. Esta etapa se hace afuera del taller.');
    expect(finished?.text).toContain('https://portal.test/portal/link/');
  });

  it('says the vehicle is ready when the last stage finishes, with the total', async () => {
    await owner('PUT', `/api/repair-jobs/${repair.id}/stages/${repair.stages[0]?.id ?? ''}`, {
      isSkipped: true,
    });
    await owner('PUT', `/api/repair-jobs/${repair.id}/stages/${repair.stages[1]?.id ?? ''}`, {
      isSkipped: true,
    });
    const moveTo = await openStageOrder(2, 250000);
    testApp.mailer.sent.length = 0;

    await moveTo('in_progress');
    await moveTo('finished');

    const finished = testApp.mailer.sent.at(-1);
    expect(finished?.subject).toBe('Tu Fiat Cronos está listo para retirar · Taller shop-1');
    expect(finished?.text).toContain('Terminamos la reparación de tu Fiat Cronos patente AB123CD');
    expect(finished?.text).toMatch(/250\.000,00 \$/);
  });

  it('leaves the total out when the shop hides the costs', async () => {
    await owner('PUT', `/api/repair-jobs/${repair.id}`, { areCostsVisible: false });
    for (const index of [0, 1]) {
      await owner('PUT', `/api/repair-jobs/${repair.id}/stages/${repair.stages[index]?.id ?? ''}`, {
        isSkipped: true,
      });
    }
    const moveTo = await openStageOrder(2, 250000);

    await moveTo('in_progress');
    await moveTo('finished');

    expect(testApp.mailer.sent.at(-1)?.text).not.toMatch(/250\.000/);
  });

  it('goes back to the plain order email once the repair is cancelled', async () => {
    const moveTo = await openStageOrder(0);
    await owner('PUT', `/api/repair-jobs/${repair.id}`, { isCancelled: true });

    await moveTo('in_progress');

    expect(testApp.mailer.sent.at(-1)?.subject).toBe(
      'Estamos trabajando en tu Fiat Cronos · Taller shop-1'
    );
  });
});
