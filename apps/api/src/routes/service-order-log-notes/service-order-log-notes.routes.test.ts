import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

interface NoteBody {
  id: string;
  author: { id: string } | null;
  text: string;
  editedAt: string | null;
}

describe('service order log note routes', () => {
  let owner: ApiCaller;
  let desk: ApiCaller;
  let otherShop: ApiCaller;
  let orderId: string;
  let path: string;

  const idOf = (body: { data?: unknown }) => (body.data as { id: string }).id;

  beforeEach(async () => {
    const testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
    desk = await testApp.signInAs('desk@shop-1.test');
    otherShop = await testApp.signInAs('owner@shop-2.test');
    const customer = await owner('POST', '/api/customers', { name: 'Ana Pérez' });
    const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId: idOf(customer.body),
      make: 'Toyota',
      model: 'Corolla',
      plate: 'AB123CD',
    });
    const order = await desk('POST', '/api/service-orders', { vehicleId: idOf(vehicle.body) });
    orderId = idOf(order.body);
    path = `/api/service-orders/${orderId}/log-notes`;
  });

  it('keeps the notes oldest first, each signed by who wrote it', async () => {
    const first = await desk('POST', path, { text: '  Llamé al cliente, aprueba el cambio  ' });
    await owner('POST', path, { text: 'Pedí la bomba al proveedor' });

    const { status, body } = await owner('GET', path);

    expect(first.status).toBe(201);
    expect(status).toBe(200);
    expect(body.data).toMatchObject([
      { text: 'Llamé al cliente, aprueba el cambio', author: { id: 'user-2' }, editedAt: null },
      { text: 'Pedí la bomba al proveedor', author: { id: 'user-1' } },
    ]);
  });

  it('rejects an empty note', async () => {
    const { status } = await desk('POST', path, { text: '   ' });

    expect(status).toBe(400);
  });

  it('lets the author edit their note and marks it as edited', async () => {
    const created = await desk('POST', path, { text: 'Ruido en la rueda' });

    const { status, body } = await desk('PUT', `${path}/${idOf(created.body)}`, {
      text: 'Ruido en la rueda delantera izquierda',
    });

    expect(status).toBe(200);
    const note = body.data as NoteBody;
    expect(note.text).toBe('Ruido en la rueda delantera izquierda');
    expect(note.editedAt).not.toBeNull();
  });

  it('keeps an advisor away from someone else’s note, but not an owner', async () => {
    const byOwner = await owner('POST', path, { text: 'Nota del dueño' });
    const byDesk = await desk('POST', path, { text: 'Nota del asesor' });

    const deskEdits = await desk('PUT', `${path}/${idOf(byOwner.body)}`, { text: 'Cambio' });
    const deskDeletes = await desk('DELETE', `${path}/${idOf(byOwner.body)}`);
    const ownerDeletes = await owner('DELETE', `${path}/${idOf(byDesk.body)}`);
    const left = await owner('GET', path);

    expect(deskEdits.status).toBe(403);
    expect(deskEdits.body.error?.code).toBe('LOG_NOTE_NOT_YOURS');
    expect(deskDeletes.status).toBe(403);
    expect(ownerDeletes.status).toBe(200);
    expect((left.body.data as NoteBody[]).map((note) => note.text)).toEqual(['Nota del dueño']);
  });

  it('closes the log once the order is cancelled', async () => {
    const created = await desk('POST', path, { text: 'Antes de cancelar' });
    await owner('POST', `/api/service-orders/${orderId}/status`, { status: 'cancelled' });

    const adds = await desk('POST', path, { text: 'Después' });
    const edits = await desk('PUT', `${path}/${idOf(created.body)}`, { text: 'Cambio' });
    const read = await desk('GET', path);

    expect(adds.status).toBe(409);
    expect(adds.body.error?.code).toBe('ORDER_LOG_CLOSED');
    expect(edits.status).toBe(409);
    expect(read.body.data).toHaveLength(1);
  });

  it('hides another shop’s order', async () => {
    const reads = await otherShop('GET', path);
    const adds = await otherShop('POST', path, { text: 'Hola' });

    expect(reads.status).toBe(404);
    expect(adds.status).toBe(404);
  });
});
