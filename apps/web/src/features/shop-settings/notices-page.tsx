'use client';

import { BellIcon } from 'lucide-react';

import { CustomerNoticesCard, SettingsPageHeader } from './components';
import { useCustomerNoticeSettings } from './hooks';

import { usePermissions } from '@/hooks/use-permissions';
import { usePlan } from '@/hooks/use-plan';

/**
 * Which status changes email the customer. Without the portal in the plan the layout shows the
 * upgrade notice instead, so the settings are not even read.
 */
export function CustomerNoticeSettingsPage() {
  const { canConfigureShop } = usePermissions();
  const { hasPortal } = usePlan();
  const notices = useCustomerNoticeSettings(hasPortal);

  if (!notices.formData) {
    return null;
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8">
      <SettingsPageHeader
        icon={BellIcon}
        title="Avisos"
        description="Qué mails recibe el cliente cuando su orden cambia de estado."
      />
      <CustomerNoticesCard
        formData={notices.formData}
        isDirty={notices.isDirty}
        isSaving={notices.isSaving}
        onFormChange={canConfigureShop ? notices.setFormData : undefined}
        onSubmit={() => {
          void notices.save();
        }}
      />
    </div>
  );
}
