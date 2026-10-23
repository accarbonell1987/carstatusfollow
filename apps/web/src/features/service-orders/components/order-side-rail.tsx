import type { ReactNode } from 'react';

/**
 * The column beside the work: total, vehicle, customer and reception. Stays in view while the
 * work scrolls on a wide screen, and falls under it on a narrow one.
 */
export function OrderSideRail({ children }: { children: ReactNode }) {
  return (
    <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-4 lg:sticky lg:top-4 lg:max-w-sm">
      {children}
    </aside>
  );
}
