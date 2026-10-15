import type { HttpHelpers } from '@core/core/services';

import type { PortalLinkShare } from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type CustomerExtensions = {
  /** A fresh link to the customer portal, to send by WhatsApp. */
  createPortalLink: (id: string) => Promise<PortalLinkShare>;
};

export function createCustomerExtensions(http: HttpHelpers, basePath: string): CustomerExtensions {
  return {
    createPortalLink: (id) => http.post<PortalLinkShare>(`${basePath}/${id}/portal-link`),
  };
}
