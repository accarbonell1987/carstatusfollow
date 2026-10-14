'use client';

import { StaffSummaryCard } from './components';

import { useStaffSession } from '@/hooks/use-staff-session';

export function DashboardPage() {
  const { profile } = useStaffSession();

  return (
    <div className="container mx-auto max-w-md px-4 py-8">
      <StaffSummaryCard profile={profile} />
    </div>
  );
}
