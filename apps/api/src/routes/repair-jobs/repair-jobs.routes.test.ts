import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

interface StageBody {
  id: string;
  position: number;
  title: string;
  state: string;
  isSkipped: boolean;
  estimatedEndDate: string | null;
  order: { id: string; number: number; status: string; total: number } | null;
}

interface RepairBody {
  id: string;
  number: number;
  status: string;
  title: string;
  holdReason: string | null;
  currentStageId: string | null;
  progress: { done: number; total: number; percent: number };
  costs: { estimated: number; spent: number; labor: number; parts: number };
  customer: { name: string };
  stages: StageBody[];
}

describe('repair job routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let vehicleId: string;

  const registerVehicle = async (plate: string) => {
    const customer = await owner('POST', '/api/customers', { name: 'Ana' });
    const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId: (customer.body.data as { id: string }).id,
      make: 'Fiat',
      model: 'Cronos',
      plate,
    });
    return (vehicle.body.data as { id: string }).id;
  };

  const openRepair = async (caller: ApiCaller = owner, body: object = {}) => {
    const { status, body: response } = await caller('POST', '/api/repair-jobs', {
      vehicleId,
      title: 'Motor: cigüeñal fundido',
      stages: [
        { title: 'Diagnóstico', estimatedAmount: 50000 },
        { title: 'Rectificado del cigüeñal', isExternal: true, estimatedAmount: 300000 },
        { title: 'Armado y prueba', estimatedEndDate: '2026-11-02', estimatedAmount: 150000 },
      ],
      ...body,
    });
    return { status, repair: response.data as RepairBody, code: response.error?.code };
  };

  const call = async (method: string, path: string, body?: unknown, caller = owner) => {
    const { status, body: response } = await caller(method, path, body);
    return { status, repair: response.data as RepairBody, code: response.error?.code };
  };

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
    vehicleId = await registerVehicle('AB123CD');
  });

  it('opens a numbered repair with its stages pending', async () => {
    const first = await openRepair();
    const second = await openRepair();

    expect(first.status).toBe(201);
    expect(first.repair).toMatchObject({
      number: 1,
      status: 'active',
      customer: { name: 'Ana' },
      progress: { done: 0, total: 3, percent: 0 },
      costs: { estimated: 500000, spent: 0 },
    });
    expect(first.repair.stages.map((stage) => [stage.position, stage.state])).toEqual([
      [0, 'pending'],
      [1, 'pending'],
      [2, 'pending'],
    ]);
    expect(first.repair.stages[2]?.estimatedEndDate).toBe('2026-11-02');
    expect(second.repair.number).toBe(2);
  });

  it('follows the stage orders as they move on the board', async () => {
    const { repair } = await openRepair();
    const [diagnosis, grinding] = repair.stages;

    const opened = await call(
      'POST',
      `/api/repair-jobs/${repair.id}/stages/${diagnosis?.id ?? ''}/order`,
      { odometerIn: 80000 }
    );
    const orderId = opened.repair.stages[0]?.order?.id ?? '';
    const order = await owner('GET', `/api/service-orders/${orderId}`);
    await owner('POST', `/api/service-orders/${orderId}/items`, {
      kind: 'labor',
      description: 'Diagnóstico',
      unitPrice: 45000,
    });
    await owner('POST', `/api/service-orders/${orderId}/status`, { status: 'in_progress' });
    await owner('POST', `/api/service-orders/${orderId}/status`, { status: 'finished' });
    await call('POST', `/api/repair-jobs/${repair.id}/stages/${grinding?.id ?? ''}/order`, {});
    const current = await call('GET', `/api/repair-jobs/${repair.id}`);

    expect(opened.status).toBe(201);
    expect(order.body.data).toMatchObject({ complaint: 'Diagnóstico', odometerIn: 80000 });
    expect(current.repair.stages.map((stage) => stage.state)).toEqual([
      'done',
      'pending',
      'pending',
    ]);
    expect(current.repair).toMatchObject({
      currentStageId: grinding?.id,
      progress: { done: 1, total: 3, percent: 33 },
      costs: { spent: 45000, labor: 45000, parts: 0 },
    });
  });

  it('finishes once every stage is done or skipped', async () => {
    const { repair } = await openRepair(owner, { stages: [{ title: 'Uno' }, { title: 'Dos' }] });
    const [first, second] = repair.stages;
    const opened = await call(
      'POST',
      `/api/repair-jobs/${repair.id}/stages/${first?.id ?? ''}/order`,
      {}
    );
    const orderId = opened.repair.stages[0]?.order?.id ?? '';
    await owner('POST', `/api/service-orders/${orderId}/status`, { status: 'in_progress' });
    await owner('POST', `/api/service-orders/${orderId}/status`, { status: 'finished' });
    const skipped = await call('PUT', `/api/repair-jobs/${repair.id}/stages/${second?.id ?? ''}`, {
      isSkipped: true,
    });

    const finished = await owner('GET', '/api/repair-jobs?status=finished');
    const open = await owner('GET', '/api/repair-jobs?status=open');

    expect(skipped.repair).toMatchObject({ status: 'finished', currentStageId: null });
    expect((finished.body.data as { total: number }).total).toBe(1);
    expect((open.body.data as { total: number }).total).toBe(0);
  });

  it('links an order opened before, only for the same vehicle and only once', async () => {
    const { repair } = await openRepair();
    const [first, second] = repair.stages;
    const order = await owner('POST', '/api/service-orders', { vehicleId });
    const orderId = (order.body.data as { id: string }).id;
    const otherVehicle = await registerVehicle('ZZ999ZZ');
    const otherOrder = await owner('POST', '/api/service-orders', { vehicleId: otherVehicle });

    const linked = await call(
      'POST',
      `/api/repair-jobs/${repair.id}/stages/${first?.id ?? ''}/order`,
      { serviceOrderId: orderId }
    );
    const again = await call(
      'POST',
      `/api/repair-jobs/${repair.id}/stages/${second?.id ?? ''}/order`,
      { serviceOrderId: orderId }
    );
    const foreign = await call(
      'POST',
      `/api/repair-jobs/${repair.id}/stages/${second?.id ?? ''}/order`,
      { serviceOrderId: (otherOrder.body.data as { id: string }).id }
    );
    const taken = await call(
      'POST',
      `/api/repair-jobs/${repair.id}/stages/${first?.id ?? ''}/order`,
      {}
    );
    const byOrder = await owner('GET', `/api/repair-jobs?serviceOrderId=${orderId}`);

    expect(linked.repair.stages[0]?.order?.id).toBe(orderId);
    expect(again.code).toBe('REPAIR_ORDER_ALREADY_LINKED');
    expect(foreign.code).toBe('REPAIR_ORDER_OTHER_VEHICLE');
    expect(taken.code).toBe('REPAIR_STAGE_HAS_ORDER');
    expect((byOrder.body.data as { data: RepairBody[] }).data.map((job) => job.id)).toEqual([
      repair.id,
    ]);
  });

  it('adds, reorders and deletes stages, keeping at least one', async () => {
    const { repair } = await openRepair(owner, { stages: [{ title: 'Uno' }] });
    const added = await call('POST', `/api/repair-jobs/${repair.id}/stages`, { title: 'Dos' });
    const [first, second] = added.repair.stages;
    const reordered = await call('POST', `/api/repair-jobs/${repair.id}/stages/reorder`, {
      stageIds: [second?.id, first?.id],
    });
    const incomplete = await call('POST', `/api/repair-jobs/${repair.id}/stages/reorder`, {
      stageIds: [second?.id],
    });
    const deleted = await call('DELETE', `/api/repair-jobs/${repair.id}/stages/${first?.id ?? ''}`);
    const last = await call('DELETE', `/api/repair-jobs/${repair.id}/stages/${second?.id ?? ''}`);

    expect(added.status).toBe(201);
    expect(reordered.repair.stages.map((stage) => [stage.position, stage.title])).toEqual([
      [0, 'Dos'],
      [1, 'Uno'],
    ]);
    expect(incomplete.status).toBe(400);
    expect(deleted.repair.stages.map((stage) => [stage.position, stage.title])).toEqual([
      [0, 'Dos'],
    ]);
    expect(last.code).toBe('LAST_REPAIR_STAGE');
  });

  it('keeps a stage with an order: no skipping, no deleting until the owner unlinks it', async () => {
    const { repair } = await openRepair();
    const stageId = repair.stages[0]?.id ?? '';
    await call('POST', `/api/repair-jobs/${repair.id}/stages/${stageId}/order`, {});
    const desk = await testApp.signInAs('desk@shop-1.test');

    const skip = await call('PUT', `/api/repair-jobs/${repair.id}/stages/${stageId}`, {
      isSkipped: true,
    });
    const removeStage = await call('DELETE', `/api/repair-jobs/${repair.id}/stages/${stageId}`);
    const removeRepair = await call('DELETE', `/api/repair-jobs/${repair.id}`);
    const deskUnlink = await call(
      'DELETE',
      `/api/repair-jobs/${repair.id}/stages/${stageId}/order`,
      undefined,
      desk
    );
    const unlinked = await call('DELETE', `/api/repair-jobs/${repair.id}/stages/${stageId}/order`);

    expect(skip.code).toBe('REPAIR_STAGE_HAS_ORDER');
    expect(removeStage.code).toBe('REPAIR_STAGE_HAS_ORDER');
    expect(removeRepair.code).toBe('REPAIR_JOB_HAS_ORDERS');
    expect(deskUnlink.status).toBe(403);
    expect(unlinked.repair.stages[0]).toMatchObject({ state: 'pending', order: null });
  });

  it('pauses with a reason, resumes, and takes no changes while cancelled', async () => {
    const { repair } = await openRepair();

    const paused = await call('PUT', `/api/repair-jobs/${repair.id}`, {
      holdReason: 'Esperando aprobación del seguro',
    });
    const onHold = await owner('GET', '/api/repair-jobs?status=on_hold');
    const resumed = await call('PUT', `/api/repair-jobs/${repair.id}`, { holdReason: null });
    const cancelled = await call('PUT', `/api/repair-jobs/${repair.id}`, { isCancelled: true });
    const blocked = await call('POST', `/api/repair-jobs/${repair.id}/stages`, { title: 'Otra' });
    const reopened = await call('PUT', `/api/repair-jobs/${repair.id}`, { isCancelled: false });

    expect(paused.repair).toMatchObject({
      status: 'on_hold',
      holdReason: 'Esperando aprobación del seguro',
    });
    expect((onHold.body.data as { total: number }).total).toBe(1);
    expect(resumed.repair.status).toBe('active');
    expect(cancelled.repair.status).toBe('cancelled');
    expect(blocked.code).toBe('REPAIR_JOB_CLOSED');
    expect(reopened.repair.status).toBe('active');
  });

  it('lets mechanics read but not plan, and keeps shops apart', async () => {
    const { repair } = await openRepair();
    const mechanic = await testApp.signInAs('mechanic@shop-1.test');
    const otherShop = await testApp.signInAs('owner@shop-2.test');

    expect((await mechanic('GET', `/api/repair-jobs/${repair.id}`)).status).toBe(200);
    expect((await openRepair(mechanic)).status).toBe(403);
    expect((await otherShop('GET', `/api/repair-jobs/${repair.id}`)).status).toBe(404);
    expect((await openRepair(otherShop)).status).toBe(404);
  });

  it('deletes a repair without orders', async () => {
    const { repair } = await openRepair();

    const deleted = await owner('DELETE', `/api/repair-jobs/${repair.id}`);

    expect(deleted.status).toBe(200);
    expect((await owner('GET', `/api/repair-jobs/${repair.id}`)).status).toBe(404);
  });
});
