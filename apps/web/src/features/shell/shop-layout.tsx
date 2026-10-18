'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { GlobalSearchDialog, ShopHeader } from './components';
import { navigationGroups } from './shell.constants';
import { getActiveHref, getVisibleGroups } from './shell.types';

import { useGlobalSearch } from '@/hooks/use-global-search';
import { usePendingAppointments } from '@/hooks/use-pending-appointments';
import { usePermissions } from '@/hooks/use-permissions';
import { useStaffSession } from '@/hooks/use-staff-session';
import { PendingAppointmentsProvider } from '@/providers/pending-appointments-provider';
import { StaffSessionProvider } from '@/providers/staff-session-provider';
import { roleLabels, routes } from '@/shared';
import { SiteFooter } from '@/shared/components';

/** Every signed-in screen: requires a session and shows the shop's navigation. */
export function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <StaffSessionProvider>
      <PendingAppointmentsProvider>
        <ShopFrame>{children}</ShopFrame>
      </PendingAppointmentsProvider>
    </StaffSessionProvider>
  );
}

function ShopFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, signOut, isSigningOut } = useStaffSession();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const globalSearch = useGlobalSearch(isSearchOpen);
  const pendingAppointments = usePendingAppointments();
  const { canManageStaff } = usePermissions();
  const groups = getVisibleGroups(navigationGroups, {
    canManageStaff,
    badges: { [routes.appointments]: pendingAppointments.count },
  });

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

  const handleSignOut = () => {
    void signOut();
  };

  return (
    <div className="bg-muted/30 flex min-h-screen flex-col">
      <ShopHeader
        shopName={profile.shop.name}
        shopLogoUrl={profile.shop.logoUrl}
        userName={profile.user.name}
        userEmail={profile.user.email}
        roleLabel={roleLabels[profile.role]}
        accountHref={routes.account}
        groups={groups}
        helpHref={routes.help}
        isHelpActive={pathname.startsWith(routes.help)}
        activeHref={activeHref}
        onSearchClick={() => {
          setIsSearchOpen(true);
        }}
        onSignOut={handleSignOut}
        isSigningOut={isSigningOut}
      />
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
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
