/** Every portal screen, signed in or not. Customers mostly arrive on a phone. */
export function PortalLayout({ children }: { children: React.ReactNode }) {
  return <div className="bg-muted/30 min-h-screen">{children}</div>;
}
