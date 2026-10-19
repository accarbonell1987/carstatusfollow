'use client';

import { StoreIcon } from 'lucide-react';
import { useState } from 'react';

import { ShopLogoCard, ShopProfileForm } from './components';
import { useShopSettings } from './hooks';

import { usePermissions } from '@/hooks/use-permissions';
import { DeleteConfirmationDialog } from '@/shared/components';

/** The shop's own profile: its logo, name, contact details, money and clock. */
export function ShopSettingsPage() {
  const settings = useShopSettings();
  const { canConfigureShop } = usePermissions();
  const [isRemoveOpen, setIsRemoveOpen] = useState(false);

  const handleRemoveLogo = async () => {
    if (await settings.removeLogo()) {
      setIsRemoveOpen(false);
    }
  };

  if (!settings.formData) {
    return null;
  }

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <div className="mb-8 flex items-center gap-3">
        <StoreIcon className="text-primary h-8 w-8" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Taller</h1>
          <p className="text-muted-foreground text-sm">
            Cómo se presenta el taller, cómo llegar y cómo cobra.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        <ShopLogoCard
          shopName={settings.formData.name}
          logoUrl={settings.logoUrl}
          isUploading={settings.isUploadingLogo}
          isRemoving={settings.isRemovingLogo}
          onPick={
            canConfigureShop
              ? (file) => {
                  void settings.uploadLogo(file);
                }
              : undefined
          }
          onRemove={
            canConfigureShop
              ? () => {
                  setIsRemoveOpen(true);
                }
              : undefined
          }
        />
        <ShopProfileForm
          formData={settings.formData}
          location={settings.location}
          isValid={settings.isValid}
          isSaving={settings.isSaving}
          onFormChange={canConfigureShop ? settings.setFormData : undefined}
          onSubmit={() => {
            void settings.save();
          }}
        />
      </div>

      <DeleteConfirmationDialog
        open={isRemoveOpen}
        onOpenChange={setIsRemoveOpen}
        entityType="logo"
        itemName="el logo del taller"
        onConfirm={() => {
          void handleRemoveLogo();
        }}
        loading={settings.isRemovingLogo}
      />
    </div>
  );
}
