'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { GlobalSearchDialog, ShopHeader } from './components';
import { navigationItems } from './shell.constants';

import { useGlobalSearch } from '@/hooks/use-global-search';
import { useStaffSession } from '@/hooks/use-staff-session';
import { StaffSessionProvider } from '@/providers/staff-session-provider';
import { routes } from '@/shared';

/** Every signed-in screen: requires a session and shows the shop's navigation. */
export function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <StaffSessionProvider>
      <ShopFrame>{children}</ShopFrame>
    </StaffSessionProvider>
  );
}

function ShopFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, signOut, isSigningOut } = useStaffSession();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const globalSearch = useGlobalSearch(isSearchOpen);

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

  const activeHref =
    navigationItems.find(({ href }) => href !== routes.home && pathname.startsWith(href))?.href ??
    routes.home;

  const handleSignOut = () => {
    void signOut();
  };

  return (
    <div className="bg-muted/30 min-h-screen">
      <ShopHeader
        shopName={profile.shop.name}
        userName={profile.user.name}
        items={navigationItems}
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
      <main>{children}</main>
    </div>
  );
}
