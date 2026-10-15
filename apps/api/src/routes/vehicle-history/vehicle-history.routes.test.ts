import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

describe('vehicle history routes', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let vehicleId: string;

  const download = async (email: string, id = vehicleId) =>
    testApp.app.request(`/api/vehicles/${id}/history.pdf`, {
      headers: { Authorization: `Bearer ${await testApp.accessTokenFor(email)}` },
    });

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
    const customer = await owner('POST', '/api/customers', { name: 'Ana Pérez' });
    const vehicle = await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId: (customer.body.data as { id: string }).id,
      make: 'Fiat',
      model: 'Cronos',
      plate: 'AB123CD',
    });
    vehicleId = (vehicle.body.data as { id: string }).id;
    const order = await owner('POST', '/api/service-orders', {
      vehicleId,
      odometerIn: 45200,
      complaint: 'Service de los 45.000',
    });
    const orderId = (order.body.data as { id: string }).id;
    await owner('POST', `/api/service-orders/${orderId}/items`, {
      kind: 'labor',
      description: 'Cambio de aceite y filtro',
      quantity: 1,
      unitPrice: 15000,
    });
    await owner('POST', `/api/service-orders/${orderId}/status`, { status: 'in_progress' });
    await owner('POST', `/api/service-orders/${orderId}/status`, { status: 'finished' });
  });

  it('sends the history as a PDF named after the plate', async () => {
    const response = await download('mechanic@shop-1.test');
    const content = new Uint8Array(await response.arrayBuffer());

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('application/pdf');
    expect(response.headers.get('Content-Disposition')).toBe(
      'attachment; filename="historial-AB123CD.pdf"'
    );
    expect(new TextDecoder().decode(content.slice(0, 5))).toBe('%PDF-');
  });

  it('needs a session and keeps shops apart', async () => {
    const anonymous = await testApp.app.request(`/api/vehicles/${vehicleId}/history.pdf`);
    const otherShop = await download('owner@shop-2.test');

    expect(anonymous.status).toBe(401);
    expect(otherShop.status).toBe(404);
  });
});
