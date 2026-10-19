'use client';

import { cn } from '@core/ui';
import { WrenchIcon } from 'lucide-react';

interface ShopBrandProps {
  name: string;
  logoUrl: string | null;
  className?: string | undefined;
}

/**
 * The shop as headers show it: its logo next to its name, or the product's wrench while it has
 * no logo. The staff header and the customer portal both use it.
 */
export function ShopBrand({ name, logoUrl, className }: ShopBrandProps) {
  return (
    <span className={cn('flex min-w-0 items-center gap-2 font-semibold', className)}>
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- served by the API, not optimizable by next/image
        <img src={logoUrl} alt="" className="h-7 max-w-24 shrink-0 object-contain" />
      ) : (
        <WrenchIcon className="text-primary h-5 w-5 shrink-0" />
      )}
      <span className="truncate">{name}</span>
    </span>
  );
}
