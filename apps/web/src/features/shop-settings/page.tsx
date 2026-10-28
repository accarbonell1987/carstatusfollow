'use client';

import { StoreIcon } from 'lucide-react';
import { useState } from 'react';

import { SettingsPageHeader, ShopLogoCard, ShopProfileForm } from './components';
import { useShopSettings } from './hooks';

import { usePermissions } from '@/hooks/use-permissions';
import { DeleteConfirmationDialog } from '@/shared/components';

/**
 * The shop's data: its logo beside the contact details, money and clock, so a wide screen
 * shows both at once. The notices and the assistant have their own pages.
 */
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
    <div className="container mx-auto px-4 py-8">
      <SettingsPageHeader
        icon={StoreIcon}
        title="Taller"
        description="Cómo se presenta el taller: logo, datos de contacto, moneda y zona horaria."
      />

      <div className="grid items-start gap-6 xl:grid-cols-[22rem_minmax(0,1fr)]">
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
