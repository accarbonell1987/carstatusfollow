import { describe, expect, it, vi } from 'vitest';

import type { PrismaClient } from '../../generated/prisma/client.js';
import type { RepairJobRepository } from '../repair-jobs/repair-job.repository.js';

import { DashboardPrismaRepository } from './dashboard.prisma.repository.js';

const date = new Date('2026-10-15T12:00:00Z');
const vehicle = { id: 'v', make: 'Fiat', model: 'Uno', plate: null };
const customer = { id: 'c', name: 'Ana', phone: 'private', email: 'private' };

function createDatabase() {
  const database = {
    serviceOrder: {
      count: vi.fn().mockResolvedValue(45),
      findMany: vi
        .fn()
        .mockResolvedValue([
          {
            id: 'id-00',
            number: 1,
            status: 'waiting_parts',
            complaint: null,
            total: { toNumber: () => 0 },
            openedAt: date,
            updatedAt: date,
            vehicle,
            customer,
          },
        ]),
    },
    appointment: {
      count: vi.fn().mockResolvedValue(45),
      findMany: vi
        .fn()
        .mockResolvedValue([
          {
            id: 'id-00',
            status: 'confirmed',
            reason: null,
            preferredDate: date,
            preferredSlot: 'morning',
            scheduledAt: date,
            shopMessage: null,
            createdAt: date,
            updatedAt: date,
            vehicle,
            customer,
            serviceType: null,
          },
        ]),
    },
  };
  return database;
}

describe('DashboardPrismaRepository', () => {
  it('uses shop-scoped exact counts and bounded date/id ordered candidates', async () => {
    const database = createDatabase();
    const repository = new DashboardPrismaRepository(
      database as unknown as PrismaClient,
      {} as RepairJobRepository
    );
    const start = new Date('2026-10-15T00:00:00Z');
    const end = new Date('2026-10-16T00:00:00Z');
    expect((await repository.orders('shop-1', 'waiting_parts', 8, true)).total).toBe(45);
    expect(database.serviceOrder.count).toHaveBeenCalledWith({
      where: { shopId: 'shop-1', status: 'waiting_parts' },
    });
    expect(database.serviceOrder.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { shopId: 'shop-1', status: 'waiting_parts' },
        orderBy: [{ openedAt: 'asc' }, { id: 'asc' }],
        take: 8,
      })
    );
    expect((await repository.appointments('shop-1', 'upcoming', start, end, 8)).total).toBe(45);
    expect(database.appointment.count).toHaveBeenCalledWith({
      where: { shopId: 'shop-1', status: 'confirmed', scheduledAt: { gte: start, lt: end } },
    });
    expect(database.appointment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { shopId: 'shop-1', status: 'confirmed', scheduledAt: { gte: start, lt: end } },
        orderBy: [{ scheduledAt: 'asc' }, { id: 'asc' }],
        take: 8,
      })
    );
    await repository.appointments('shop-2', 'pending', start, end, 8);
    expect(database.appointment.count).toHaveBeenLastCalledWith({
      where: { shopId: 'shop-2', status: 'requested' },
    });
    expect(database.appointment.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ orderBy: [{ preferredDate: 'asc' }, { id: 'asc' }], take: 8 })
    );
  });
});
