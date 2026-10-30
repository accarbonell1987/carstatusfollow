import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';

import { ShopLayout } from './shop-layout';

const { permissions } = vi.hoisted(() => ({ permissions: { canWriteRecords: true } }));

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('@/providers/staff-session-provider', () => ({
  StaffSessionProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('@/providers/pending-appointments-provider', () => ({
  PendingAppointmentsProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('@/providers/hub-theme-sync', () => ({ HubThemeSync: () => null }));
vi.mock('@/hooks/use-staff-session', () => ({
  useStaffSession: () => ({
    profile: {
      role: 'owner',
      modules: [],
      shop: { name: 'Taller', logoUrl: null },
      user: { name: 'Ana' },
    },
  }),
}));
vi.mock('@/hooks/use-permissions', () => ({ usePermissions: () => permissions }));
vi.mock('@/hooks/use-domain-services', () => ({
  useDomainServices: () => ({
    feedback: { send: vi.fn() },
    assistant: {},
    serviceOrders: {},
    appointments: {},
    vehicles: {},
    customers: {},
  }),
}));
vi.mock('@/hooks/use-pending-appointments', () => ({
  usePendingAppointments: () => ({ count: 0 }),
}));
vi.mock('@/hooks/use-plan-usage', () => ({ usePlanUsage: () => null }));

it('offers one assistant launcher to a role allowed to write', () => {
  permissions.canWriteRecords = true;
  const markup = renderToStaticMarkup(<ShopLayout>Contenido</ShopLayout>);

  expect(markup.match(/aria-label="Abrir asistente"/g)).toHaveLength(1);
  expect(markup).not.toContain('aria-label="Asistente"');
});

it('does not offer assistant access to a role that cannot write', () => {
  permissions.canWriteRecords = false;
  const markup = renderToStaticMarkup(<ShopLayout>Contenido</ShopLayout>);

  expect(markup).not.toContain('aria-label="Abrir asistente"');
  expect(markup).not.toContain('aria-label="Asistente"');
});
