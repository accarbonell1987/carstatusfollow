'use client';

import { usePathname } from 'next/navigation';

import { ShopHeader } from './components';
import { navigationItems } from './shell.constants';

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
  const { profile, signOut, isSigningOut } = useStaffSession();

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
        onSignOut={handleSignOut}
        isSigningOut={isSigningOut}
      />
      <main>{children}</main>
    </div>
  );
}
