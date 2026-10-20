'use client';

import { useStaffSession } from './use-staff-session';

/** What the signed-in role may do; mirrors the API's requireRole checks. */
export function usePermissions() {
  const { profile } = useStaffSession();
  const isOwner = profile.role === 'owner';

  return {
    canWriteRecords: isOwner || profile.role === 'front_desk',
    canDeleteRecords: isOwner,
    /** Prices are the owner's call. */
    canEditCatalog: isOwner,
    /** The front desk may add a missing service or part while filling an order. */
    canCreateCatalogEntries: isOwner || profile.role === 'front_desk',
    /** Maintenance plans and when to call, like prices, are the owner's call. */
    canConfigureMaintenance: isOwner,
    /** What customers see about the shop is the owner's call too. */
    canConfigureShop: isOwner,
  };
}
