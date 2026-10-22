import { beforeEach, describe, expect, it } from 'vitest';

import { createTestApp, type ApiCaller } from '../../test-support/create-test-app.js';

describe('new vehicle email to the owner', () => {
  let testApp: Awaited<ReturnType<typeof createTestApp>>;
  let owner: ApiCaller;
  let customerId: string;

  beforeEach(async () => {
    testApp = await createTestApp();
    owner = await testApp.signInAs('owner@shop-1.test');
    const customer = await owner('POST', '/api/customers', { name: 'Ana Pérez' });
    customerId = (customer.body.data as { id: string }).id;
    testApp.authRepository.profiles.push({
      user: { id: 'user-2', email: 'desk@shop-1.test', name: 'Beto Asesor' },
      shop: { id: 'shop-1', name: 'Shop 1', slug: 'shop-1', currency: 'PYG', logoUrl: null },
      role: 'front_desk',
    });
  });

  it('tells the owner what came in and who registered it', async () => {
    const { status } = await testApp.registerVehicleAs('desk@shop-1.test', {
      customerId,
      make: 'Toyota',
      model: 'Corolla',
      year: 2019,
      plate: 'AB123CD',
    });

    expect(status).toBe(201);
    expect(testApp.mailer.sent).toHaveLength(1);
    const [email] = testApp.mailer.sent;
    expect(email).toMatchObject({
      to: 'owner@shop-1.test',
      subject: 'Vehículo nuevo: Toyota Corolla 2019 AB123CD',
    });
    expect(email?.text).toContain('Cliente: Ana Pérez');
    expect(email?.text).toContain('Lo cargó: Beto Asesor');
    expect(email?.text).toContain('Fotos: 1');
  });

  it('does not write to the owner about a vehicle they registered', async () => {
    await testApp.registerVehicleAs('owner@shop-1.test', {
      customerId,
      make: 'Toyota',
      model: 'Corolla',
    });

    expect(testApp.mailer.sent).toHaveLength(0);
  });

  it('keeps the vehicle when the email cannot go out', async () => {
    testApp.mailer.failure = new Error('SMTP down');

    const { status } = await testApp.registerVehicleAs('desk@shop-1.test', {
      customerId,
      make: 'Toyota',
      model: 'Corolla',
    });

    expect(status).toBe(201);
  });
});
