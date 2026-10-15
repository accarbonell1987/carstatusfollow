'use client';

import { StoreIcon } from 'lucide-react';

import { ShopProfileForm } from './components';
import { useShopSettings } from './hooks';

import { usePermissions } from '@/hooks/use-permissions';

/** The shop's own profile: its name, contact details and where it is on the map. */
export function ShopSettingsPage() {
  const settings = useShopSettings();
  const { canConfigureShop } = usePermissions();

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <div className="mb-8 flex items-center gap-3">
        <StoreIcon className="text-primary h-8 w-8" />
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Taller</h1>
          <p className="text-muted-foreground text-sm">Cómo se presenta el taller y cómo llegar.</p>
        </div>
      </div>

      {settings.formData ? (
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
      ) : null}
    </div>
  );
}
