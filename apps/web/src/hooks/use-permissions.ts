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
    /** Maintenance plans and when to call, like prices, are the owner's call. */
    canConfigureMaintenance: isOwner,
    /** Who works in the shop, and as what. */
    canManageStaff: isOwner,
    /** What customers see about the shop is the owner's call too. */
    canConfigureShop: isOwner,
  };
}
