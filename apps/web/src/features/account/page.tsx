'use client';

import { CircleUserIcon } from 'lucide-react';

import { PasswordCard, ProfileCard } from './components';
import { usePasswordForm, useProfileForm } from './hooks';

import { useStaffSession } from '@/hooks/use-staff-session';
import { roleLabels } from '@/shared';

/** Mi cuenta: what every member, whatever the role, can change about themselves. */
export function AccountPage() {
  const { profile } = useStaffSession();
  const profileForm = useProfileForm();
  const passwordForm = usePasswordForm();

  const handleProfileSubmit = () => {
    void profileForm.save();
  };

  const handlePasswordSubmit = () => {
    void passwordForm.save();
  };

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <div className="mb-8 flex items-center gap-3">
        <CircleUserIcon className="text-primary h-8 w-8" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Mi cuenta</h1>
          <p className="text-muted-foreground text-sm">
            {roleLabels[profile.role]} en {profile.shop.name}. El rol lo cambia el dueño.
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-6">
        <ProfileCard
          formData={profileForm.formData}
          canSave={profileForm.canSave}
          isSaving={profileForm.isSaving}
          onFormChange={profileForm.setFormData}
          onSubmit={handleProfileSubmit}
        />
        <PasswordCard
          formData={passwordForm.formData}
          issue={passwordForm.issue}
          isSaving={passwordForm.isSaving}
          onFormChange={passwordForm.setFormData}
          onSubmit={handlePasswordSubmit}
        />
      </div>
    </div>
  );
}
