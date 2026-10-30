// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';

import { ShopLayout } from '../shop-layout';

import { AssistantChatLauncher } from './assistant-chat-launcher';
import { ShopHeader } from './shop-header';

import { button, click, field, renderComponent } from '@/test-utils/render-component';

vi.mock('./mobile-navigation', () => ({ MobileNavigation: () => null }));
vi.mock('./desktop-navigation', () => ({ DesktopNavigation: () => null }));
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
vi.mock('@/hooks/use-permissions', () => ({ usePermissions: () => ({ canWriteRecords: true }) }));
const { services } = vi.hoisted(() => ({
  services: {
    feedback: { send: vi.fn() },
    assistant: { listConversations: () => Promise.resolve([]) },
    serviceOrders: {},
    appointments: {},
    vehicles: {},
    customers: {},
  },
}));
vi.mock('@/hooks/use-domain-services', () => ({ useDomainServices: () => services }));
vi.mock('@/hooks/use-pending-appointments', () => ({
  usePendingAppointments: () => ({ count: 0 }),
}));
vi.mock('@/hooks/use-plan-usage', () => ({ usePlanUsage: () => null }));
vi.mock('@/hooks/use-dictation', () => ({
  useDictation: () => ({
    isSupported: false,
    isListening: false,
    isTranscribing: false,
    interim: '',
    start: vi.fn(),
    stop: vi.fn(),
  }),
}));

let mounted: Awaited<ReturnType<typeof renderComponent>> | null = null;
afterEach(async () => {
  await mounted?.unmount();
  mounted = null;
});

it('does not offer assistant access in the header', async () => {
  mounted = await renderComponent(
    <ShopHeader
      shopName="Taller"
      shopLogoUrl={null}
      userName="Ana"
      roleLabel="Dueño"
      groups={[]}
      helpHref="/help"
      isHelpActive={false}
      activeHref={null}
      newReceptionHref={null}
      onSearchClick={vi.fn()}
      onFeedbackClick={vi.fn()}
    />
  );

  expect(button('Asistente')).toBeNull();
});

it('opens the existing chat panel from the shop launcher', async () => {
  mounted = await renderComponent(<ShopLayout>Contenido</ShopLayout>);

  await click(button('Abrir asistente'));

  expect(field('Escribí tu pregunta')).not.toBeNull();
});

it('opens the assistant from the launcher', async () => {
  const onOpen = vi.fn();
  mounted = await renderComponent(<AssistantChatLauncher onOpen={onOpen} />);

  await click(button('Abrir asistente'));

  expect(onOpen).toHaveBeenCalledOnce();
});
