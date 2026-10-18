import { describe, expect, it, vi } from 'vitest';

import type { Appointment } from '../../domain/appointment.js';
import type { ServiceOrderSummary } from '../../domain/service-order.js';
import type { AppointmentRepository } from '../appointments/appointment.repository.js';
import type { RepairJobRepository } from '../repair-jobs/repair-job.repository.js';
import type { ServiceOrderRepository } from '../service-orders/service-order.repository.js';

import { DashboardListRepository } from './dashboard.repository.js';

const vehicle = { id: 'v', make: 'Fiat', model: 'Uno', plate: null };
const customer = { id: 'c', name: 'Ana', phone: 'private' };
const date = new Date('2026-10-15T12:00:00Z');
const ids = Array.from(
  { length: 45 },
  (_, index) => `id-${String(index).padStart(2, '0')}`
).reverse();
const orders = ids.map((id, index): ServiceOrderSummary => ({
  id,
  number: index + 1,
  status: 'waiting_parts',
  vehicle,
  customer,
  complaint: null,
  total: 0,
  openedAt: date,
  updatedAt: date,
}));
const appointments = ids.map((id): Appointment => ({
  id,
  status: 'confirmed',
  vehicle,
  customer: { ...customer, email: 'private' },
  serviceType: null,
  reason: null,
  preferredDate: '2026-10-15',
  preferredSlot: 'morning',
  scheduledAt: date,
  shopMessage: null,
  createdAt: date,
  updatedAt: date,
}));

describe('DashboardListRepository', () => {
  it('selects deterministic oldest orders and chronological appointments across >40 tied rows without losing exact counts', async () => {
    const orderRepository = {
      list: vi.fn((_shop: string, { page, pageSize }: { page: number; pageSize: number }) =>
        Promise.resolve({
          data: orders.slice((page - 1) * pageSize, page * pageSize),
          total: orders.length,
          page,
          pageSize,
        })
      ),
    } as unknown as ServiceOrderRepository;
    const appointmentRepository = {
      list: vi.fn((_shop: string, { page, pageSize }: { page: number; pageSize: number }) =>
        Promise.resolve({
          data: appointments.slice((page - 1) * pageSize, page * pageSize),
          total: appointments.length,
          page,
          pageSize,
        })
      ),
    } as unknown as AppointmentRepository;
    const repository = new DashboardListRepository(
      orderRepository,
      appointmentRepository,
      {} as RepairJobRepository
    );
    const [waiting, agenda] = await Promise.all([
      repository.orders('shop-1', 'waiting_parts', 8, true),
      repository.appointments(
        'shop-1',
        'upcoming',
        new Date('2026-10-15T00:00:00Z'),
        new Date('2026-10-16T00:00:00Z'),
        8
      ),
    ]);
    expect(waiting.total).toBe(45);
    expect(agenda.total).toBe(45);
    expect(waiting.data.map(({ id }) => id)).toEqual(ids.slice(-8).reverse());
    expect(agenda.data.map(({ id }) => id)).toEqual(ids.slice(-8).reverse());
  });
});
