'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import {
  ConfigurationFrame,
  GlobalSearchDialog,
  PlanUpgradeNotice,
  PlanUsageBanner,
  ShopHeader,
} from './components';
import { navigationGroups } from './shell.constants';
import { getActiveHref, getMissingModule, getVisibleGroups } from './shell.types';

import { AssistantChatPanel } from '@/features/assistant-chat';
import { useDomainServices } from '@/hooks/use-domain-services';
import { useFeedbackDialog } from '@/hooks/use-feedback-dialog';
import { useGlobalSearch } from '@/hooks/use-global-search';
import { usePendingAppointments } from '@/hooks/use-pending-appointments';
import { usePermissions } from '@/hooks/use-permissions';
import { usePlanUsage } from '@/hooks/use-plan-usage';
import { useStaffSession } from '@/hooks/use-staff-session';
import { analytics } from '@/lib/analytics';
import { HUB_ORIGIN } from '@/lib/api';
import { HubThemeSync } from '@/providers/hub-theme-sync';
import { PendingAppointmentsProvider } from '@/providers/pending-appointments-provider';
import { StaffSessionProvider } from '@/providers/staff-session-provider';
import { roleLabels, routes } from '@/shared';
import { FeedbackDialog, SiteFooter } from '@/shared/components';

/** Every signed-in screen: requires a session and shows the shop's navigation. */
export function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <StaffSessionProvider>
      <HubThemeSync />
      <PendingAppointmentsProvider>
        <ShopFrame>{children}</ShopFrame>
      </PendingAppointmentsProvider>
    </StaffSessionProvider>
  );
}

function ShopFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile } = useStaffSession();
  const { canWriteRecords } = usePermissions();
  const { feedback } = useDomainServices();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const feedbackDialog = useFeedbackDialog(feedback.send);
  const globalSearch = useGlobalSearch(isSearchOpen);
  const pendingAppointments = usePendingAppointments();
  const orderAllowance = usePlanUsage();
  const changePlanHref = profile.role === 'owner' ? `${HUB_ORIGIN}/settings/billing` : undefined;
  const groups = getVisibleGroups(navigationGroups, {
    badges: { [routes.appointments]: pendingAppointments.count },
    modules: profile.modules,
    isOwner: profile.role === 'owner',
  });
  // A screen outside the plan never mounts, so its data is never asked for.
  const missingModule = getMissingModule(navigationGroups, pathname, profile.modules);

  // A shop that keeps reaching screens outside its plan is a shop that may want a bigger one.
  useEffect(() => {
    if (missingModule) {
      analytics.track('plan_upgrade_seen', { module: missingModule });
    }
  }, [missingModule]);

  // Ctrl+K (Cmd+K on a Mac) opens the search from any screen.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        setIsSearchOpen((isOpen) => !isOpen);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const goTo = (href: string) => {
    setIsSearchOpen(false);
    router.push(href);
  };

  // Screens outside the navigation, like the account, highlight no section.
  const activeHref = getActiveHref(navigationGroups, pathname);
  const configurationGroup = groups.find(
    (group) => group.id === 'settings' && group.items.some((item) => item.href === activeHref)
  );

  return (
    <div className="bg-muted/30 flex min-h-screen flex-col">
      <ShopHeader
        shopName={profile.shop.name}
        shopLogoUrl={profile.shop.logoUrl}
        userName={profile.user.name}
        roleLabel={roleLabels[profile.role]}
        groups={groups}
        helpHref={routes.help}
        isHelpActive={pathname.startsWith(routes.help)}
        activeHref={activeHref}
        newReceptionHref={canWriteRecords ? routes.newReception : null}
        onSearchClick={() => {
          setIsSearchOpen(true);
        }}
        onAssistantClick={
          canWriteRecords
            ? () => {
                setIsAssistantOpen(true);
              }
            : null
        }
        onFeedbackClick={() => {
          feedbackDialog.openDialog();
        }}
      />
      {orderAllowance ? (
        <PlanUsageBanner orders={orderAllowance} changePlanHref={changePlanHref} />
      ) : null}
      {canWriteRecords ? (
        <AssistantChatPanel open={isAssistantOpen} onOpenChange={setIsAssistantOpen} />
      ) : null}
      <FeedbackDialog {...feedbackDialog.dialogProps} />
      <GlobalSearchDialog
        open={isSearchOpen}
        search={globalSearch.search}
        results={globalSearch.results}
        isLoading={globalSearch.isLoading}
        isTooShort={globalSearch.isTooShort}
        onOpenChange={setIsSearchOpen}
        onSearchChange={globalSearch.setSearch}
        onSelectOrder={(order) => {
          goTo(routes.serviceOrder(order.id));
        }}
        onSelectVehicle={(vehicle) => {
          goTo(routes.vehicleHistory(vehicle.id));
        }}
        onSelectCustomer={(customer) => {
          goTo(routes.customerHistory(customer.id));
        }}
      />
      {/* The main area grows, so the footer sits at the bottom even on a short screen. */}
      <main className="flex-1">
        {missingModule ? (
          <PlanUpgradeNotice module={missingModule} changePlanHref={changePlanHref} />
        ) : configurationGroup ? (
          <ConfigurationFrame group={configurationGroup} activeHref={activeHref}>
            {children}
          </ConfigurationFrame>
        ) : (
          children
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
